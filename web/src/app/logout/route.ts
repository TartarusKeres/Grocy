// Owner WP: P1-09
// Legacy route (reference/ui-routes.md):
//   GET /logout -> LoginController::Logout
import type { NextRequest } from "next/server";

import { isForeignOrigin } from "@/server/api/csrf";
import { logoutSession } from "@/server/auth";
import { isSecureRequest, parseCookieHeader, serializeCookie } from "@/server/auth/cookies";

/**
 * Port of `LoginController::Logout`: deletes the session tokens of the request's cookies and
 * redirects to `/` (which leads to `/login`). A plain GET, like legacy (a prefetch logs out).
 * FIX-006 (decision `fix-006-logout-cross-origin`): a request started by another origin
 * (`Sec-Fetch-Site: cross-site|same-site`) only redirects and keeps the session (legacy logs out).
 */
export async function GET(request: NextRequest): Promise<Response> {
  const changes = isForeignOrigin(request)
    ? []
    : await logoutSession(parseCookieHeader(request.headers.get("cookie")));
  const target = request.nextUrl.clone();
  target.pathname = "/";
  target.search = "";
  const response = new Response(null, { status: 302, headers: { Location: target.toString() } });
  const secure = isSecureRequest(request.headers, request.nextUrl);
  for (const change of changes) {
    response.headers.append("Set-Cookie", serializeCookie(change, secure));
  }
  return response;
}
