// Owner WP: P1-09
import { NextResponse, type NextRequest } from "next/server";

import { authProviderName, getConfig } from "@/server/config";
import { isAuthBypassed } from "@/server/auth/modes";
import {
  SESSION_TOKEN_COOKIE_NAME_ACCESS,
  SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME,
} from "@/server/auth/constants";

/**
 * Cheap first line of the page auth (ADR-007): a page request without any session cookie is
 * redirected to `/login`. It never validates a token; layouts, pages and `apiRoute()` do
 * (`@/server/auth`). Public: `/`, `/login`, `/api/**` (answers 401 itself), static assets.
 * Skipped when no session cookie is needed: auth-bypass modes and the reverse-proxy provider.
 */
export function proxy(request: NextRequest): NextResponse {
  const config = getConfig();
  if (isAuthBypassed(config) || authProviderName(config.settings.AUTH_CLASS) !== "default") {
    return NextResponse.next();
  }
  const path = request.nextUrl.pathname;
  if (path === "/" || path === "/login") return NextResponse.next();
  if (
    request.cookies.has(SESSION_TOKEN_COOKIE_NAME_ACCESS) ||
    request.cookies.has(SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME)
  ) {
    return NextResponse.next();
  }
  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    // Everything except the API, Next.js internals and files with an extension (static assets).
    "/((?!api/|_next/|manifest|.*\\.[^/]+$).*)",
  ],
};
