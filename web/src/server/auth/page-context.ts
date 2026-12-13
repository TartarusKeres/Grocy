// Owner WP: P1-09
import "server-only";

import { cookies, headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";

import type { PermissionName, RequestContext } from "@/server/contracts";

import { authenticate } from "./authenticate";

/**
 * Request context of a page render (layouts, pages, page loaders). Server Components cannot
 * set cookies, so a remember-me token authenticates on its own here and the access token is
 * renewed by the next API call (decision `p1-09-page-remember-me`). Memoised per request.
 */
export const getPageAuthentication = cache(async (isPublic: boolean): Promise<RequestContext> => {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const jar = new Map<string, string>();
  for (const cookie of cookieStore.getAll()) jar.set(cookie.name, cookie.value);
  const host = headerList.get("host") ?? "localhost";
  const { ctx } = await authenticate({
    request: {
      url: new URL(`http://${host}/`),
      headers: new Headers(headerList),
      cookies: jar,
      routeKind: "page",
    },
    isPublic,
    canSetCookies: false,
  });
  return ctx;
});

/**
 * The request context of an authenticated page; redirects to `/login` when the request is not
 * authenticated (legacy `BaseAuthMiddleware`: 302 to `/login`).
 */
export async function getPageRequestContext(): Promise<RequestContext> {
  const ctx = await getPageAuthentication(false);
  if (!ctx.authenticated) redirect("/login");
  return ctx;
}

/** The request context of a public page (`/`, `/login`): no user. */
export function getPublicPageRequestContext(): Promise<RequestContext> {
  return getPageAuthentication(true);
}

/**
 * Port of `User::CheckPermission` in page controllers: renders the 403 page (`forbidden()`)
 * when the user lacks `permission`. Returns the context for convenience.
 */
export async function requirePagePermission(permission: PermissionName): Promise<RequestContext> {
  const ctx = await getPageRequestContext();
  if (!ctx.permissions.has(permission)) forbidden();
  return ctx;
}
