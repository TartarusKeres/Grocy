// Owner WP: P1-09
import "server-only";

import { cookies } from "next/headers";

import { HttpError, type ApiAuthMode, type RequestContext } from "@/server/contracts";

import { authenticate, type AuthenticateOptions } from "./authenticate";
import { nextCookieOptions, parseCookieHeader, type CookieChange } from "./cookies";

/** Writes session cookie changes to the response of the current route handler. */
export type CookieWriter = (changes: readonly CookieChange[]) => Promise<void>;

/** Writes through Next.js `cookies()` (route handlers merge them into the response). */
export const nextCookieWriter: CookieWriter = async (changes) => {
  if (changes.length === 0) return;
  const jar = await cookies();
  for (const change of changes) jar.set(nextCookieOptions(change));
};

export interface ApiContextResolverOptions extends Partial<
  Omit<AuthenticateOptions, "request" | "isPublic" | "canSetCookies">
> {
  readonly writeCookies?: CookieWriter;
}

/**
 * The `ApiContextResolver` of P1-08's `apiRoute()`: authenticates with the session cookie (or the
 * reverse-proxy header; ADR-011: no API keys, `ical` behaves like `default`), writes refreshed
 * session cookies, and throws `HttpError(401)` when the request is not authenticated (legacy
 * answered 401 with an empty body).
 */
export function createApiContextResolver(options: ApiContextResolverOptions = {}) {
  const { writeCookies = nextCookieWriter, ...authOptions } = options;
  return async (request: Request, auth: ApiAuthMode): Promise<RequestContext> => {
    const { ctx, cookies: changes } = await authenticate({
      ...authOptions,
      request: {
        url: new URL(request.url),
        headers: request.headers,
        cookies: parseCookieHeader(request.headers.get("cookie")),
        routeKind: auth === "ical" ? "ical" : "api",
      },
      isPublic: auth === "public",
      canSetCookies: true,
    });
    await writeCookies(changes);
    if (auth !== "public" && !ctx.authenticated) throw new HttpError(401, "Unauthorized");
    return ctx;
  };
}

/** The production resolver, re-exported by `@/server/api/context`. */
export const resolveApiRequestContext = createApiContextResolver();
