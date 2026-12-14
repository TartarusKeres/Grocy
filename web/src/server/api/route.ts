import "server-only";

import {
  PermissionMissingError,
  runWithRequestContext,
  type ApiMethod,
  type ApiMethodDefinition,
  type ApiRouteDefinition,
  type ApiRouteHandlers,
  type NextRouteContext,
  type RequestContext,
  type RouteHandler,
  type RouteParams,
} from "@/server/contracts";

import { parseRequestBody } from "./body";
import { resolveApiRequestContext, type ApiContextResolver } from "./context";
import { CROSS_ORIGIN_BLOCKED, isCrossOriginWrite } from "./csrf";
import { errorResponse } from "./errors";
import { genericError } from "./responses";

// Owner WP: P1-08
const METHODS: readonly ApiMethod[] = ["GET", "POST", "PUT", "DELETE"];

export interface ApiRouteDependencies {
  /** Authentication and request context (P1-09); tests pass their own. */
  readonly resolveContext: ApiContextResolver;
}

/** Next.js route params → plain strings (catch-all segments joined with `/`). */
async function routeParams(context: NextRouteContext | undefined): Promise<RouteParams> {
  // Next 16.5 passes a context whose `params` resolves to undefined on non-dynamic routes.
  const raw = (context ? await context.params : undefined) ?? {};
  const params: RouteParams = {};
  for (const [name, value] of Object.entries(raw)) {
    if (value !== undefined) params[name] = Array.isArray(value) ? value.join("/") : value;
  }
  return params;
}

function methodHandler<P extends RouteParams>(
  definition: ApiMethodDefinition<P>,
  deps: ApiRouteDependencies,
): RouteHandler {
  return async (request, context) => {
    // FIX-006: session cookies are SameSite=Lax, so sibling subdomains and other ports could post.
    if (isCrossOriginWrite(request)) return genericError(CROSS_ORIGIN_BLOCKED, 403);
    let ctx: RequestContext | undefined;
    try {
      ctx = await deps.resolveContext(request, definition.auth ?? "default");
      const current = ctx;
      return await runWithRequestContext(current, async () => {
        // Legacy: User::CheckPermission in the controller (controllers/Users/User.php, line 54).
        if (definition.permission && !current.permissions.has(definition.permission)) {
          throw new PermissionMissingError(definition.permission);
        }
        let body: Promise<Record<string, unknown>> | undefined;
        return await definition.handler({
          request,
          params: (await routeParams(context)) as P,
          searchParams: new URL(request.url).searchParams,
          ctx: current,
          body: () => (body ??= parseRequestBody(request)),
        });
      });
    } catch (error) {
      return errorResponse(error, { details: ctx?.mode === "dev", requestId: ctx?.requestId });
    }
  };
}

/** `OPTIONS` answers 200 with an empty body (ADR-011: no CORS headers). */
const optionsHandler: RouteHandler = () => Promise.resolve(new Response(null, { status: 200 }));

/**
 * Builds `apiRoute()` with explicit dependencies. App code uses {@link apiRoute}; tests use this
 * with their own context resolver.
 */
export function createApiRoute(deps: ApiRouteDependencies) {
  return function apiRoute<P extends RouteParams, D extends ApiRouteDefinition<P>>(
    definition: D,
  ): ApiRouteHandlers<keyof D & ApiMethod> {
    const handlers: Record<string, RouteHandler> = { OPTIONS: optionsHandler };
    for (const method of METHODS) {
      const methodDefinition = definition[method];
      if (methodDefinition) handlers[method] = methodHandler(methodDefinition, deps);
    }
    return handlers as ApiRouteHandlers<keyof D & ApiMethod>;
  };
}

/**
 * The API route wrapper (contract `ApiRouteFactory`, `@/server/contracts/api`). For each defined
 * method: cross-origin write guard (403, FIX-006), request context (authentication, P1-09), static permission check (403), handler inside
 * the AsyncLocalStorage context, legacy exception mapping. `OPTIONS` is always exported.
 *
 * ```ts
 * export const { GET, POST, OPTIONS } = apiRoute({
 *   GET: { handler: async ({ ctx }) => apiResponse(await listThings(ctx)) },
 *   POST: { permission: PERMISSION.MASTER_DATA_EDIT, handler: async ({ body }) => … },
 * });
 * ```
 */
export const apiRoute = createApiRoute({ resolveContext: resolveApiRequestContext });

/** Methods the fallback route answers. */
const FALLBACK_METHODS = ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"] as const;

/**
 * Handlers for `app/api/[...notFound]/route.ts`: every method answers
 * `404 {"error_message": "Not found"}` without authentication. ADR-011: one JSON error shape (legacy
 * answered 200 with an empty HTML body, notes/P1-08__P1-02__unknown-api-path-behaviour.md).
 */
export function notFoundRoute(): Record<(typeof FALLBACK_METHODS)[number], RouteHandler> {
  const handler: RouteHandler = () => Promise.resolve(genericError("Not found", 404));
  return Object.fromEntries(FALLBACK_METHODS.map((m) => [m, handler])) as Record<
    (typeof FALLBACK_METHODS)[number],
    RouteHandler
  >;
}
