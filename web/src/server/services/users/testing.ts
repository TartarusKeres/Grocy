// Owner WP: P2-01
// Test-only helpers for the user API route tests (never import from app code).
import "server-only";

import type { NextRouteContext } from "@/server/contracts";

/** The second route-handler argument with these params. */
export function routeContext(params: Record<string, string> = {}): NextRouteContext {
  return { params: Promise.resolve(params) };
}

/** A request to `path` (JSON body when given). */
export function apiRequest(method: string, path: string, body?: unknown): Request {
  return new Request(`http://localhost/api${path}`, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
}

/** Status and parsed JSON body (null when empty). */
export async function read(res: Response): Promise<{ status: number; body: unknown }> {
  const text = await res.text();
  return { status: res.status, body: text === "" ? null : (JSON.parse(text) as unknown) };
}
