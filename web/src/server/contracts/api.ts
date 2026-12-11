import "server-only";

import type { PermissionName } from "./permissions";
import type { RequestContext } from "./request-context";

/**
 * API route contract (frozen after GATE-1, ADR-003). Implemented by `apiRoute()` in
 * `@/server/api` (P1-08). Every `src/app/api/**\/route.ts` is a thin adapter:
 *
 * ```ts
 * export const { GET, POST, OPTIONS } = apiRoute<{ entity: string }>({
 *   GET: { handler: async ({ ctx, params }) => apiResponse(await listObjects(ctx, params.entity)) },
 *   POST: { permission: PERMISSION.MASTER_DATA_EDIT, handler: … },
 * });
 * ```
 *
 * `apiRoute()` adds, for every method: CORS headers, authentication (P1-09), the static permission
 * check, the request context (AsyncLocalStorage), and the legacy exception mapping
 * (`ExceptionController`: `{"error_message", "error_details"?}` with the `HttpError` status or 500).
 * `OPTIONS` (CORS preflight) is always exported and answers 200 with an empty body.
 */

/** HTTP methods used by the legacy API (besides `OPTIONS`, which `apiRoute()` adds). */
export type ApiMethod = "GET" | "POST" | "PUT" | "DELETE";

/**
 * How a route authenticates (P1-09):
 * - `default`: session cookie or API key (`GROCY-API-KEY` header or query parameter); 401 when
 *   missing or invalid. Bypassed in dev/demo/prerelease/embedded/`DISABLE_AUTH` modes (default user).
 * - `ical`: like `default`, and additionally `?secret=<special-purpose-calendar-ical key>`.
 * - `public`: no authentication. No legacy API route uses it; reserved.
 */
export type ApiAuthMode = "default" | "public" | "ical";

/** Decoded dynamic route segments, for example `{ entity: "products", objectId: "12" }`. */
export type RouteParams = Record<string, string>;

/** What a method handler receives. */
export interface ApiHandlerArgs<P extends RouteParams = RouteParams> {
  readonly request: Request;
  /** Decoded path parameters. */
  readonly params: P;
  /** The query string (`query[]`, `order`, `limit`, `offset`, …). */
  readonly searchParams: URLSearchParams;
  /** The request context of the authenticated user. */
  readonly ctx: RequestContext;
  /**
   * Port of `BaseApiController::GetParsedAndFilteredRequestBody`: requires
   * `Content-Type: application/json` (else `HttpError(400, "Bad Content-Type")`), parses the JSON
   * object and sanitises every non-boolean, non-array value like legacy (HTMLPurifier allow-list,
   * then `&amp;`/`&gt;`/`&lt;` un-escaped).
   */
  body(): Promise<Record<string, unknown>>;
}

/** A method handler. Build the response with the `@/server/api` helpers (P1-08). */
export type ApiHandler<P extends RouteParams = RouteParams> = (
  args: ApiHandlerArgs<P>,
) => Promise<Response>;

/** Definition of one HTTP method of a route. */
export interface ApiMethodDefinition<P extends RouteParams = RouteParams> {
  /**
   * Checked before the handler runs: `PermissionMissingError` (403) when missing. Permissions that
   * depend on the request (for example per entity on `/api/objects/{entity}`) are checked inside
   * the handler, in the same place legacy checks them.
   */
  readonly permission?: PermissionName;
  /** Default: `"default"`. */
  readonly auth?: ApiAuthMode;
  readonly handler: ApiHandler<P>;
}

/** The argument of `apiRoute()`: one definition per implemented method. */
export type ApiRouteDefinition<P extends RouteParams = RouteParams> = {
  readonly [M in ApiMethod]?: ApiMethodDefinition<P>;
};

/** The second argument Next.js passes to a route handler. */
export interface NextRouteContext {
  readonly params: Promise<Record<string, string | string[] | undefined>>;
}

/** A Next.js App Router route handler. */
export type RouteHandler = (request: Request, context: NextRouteContext) => Promise<Response>;

/** The exports of a route file: the defined methods plus `OPTIONS`. */
export type ApiRouteHandlers<M extends ApiMethod> = {
  readonly [K in M | "OPTIONS"]: RouteHandler;
};

/** Signature of `apiRoute()` (P1-08). */
export type ApiRouteFactory = <P extends RouteParams, D extends ApiRouteDefinition<P>>(
  definition: D,
) => ApiRouteHandlers<keyof D & ApiMethod>;
