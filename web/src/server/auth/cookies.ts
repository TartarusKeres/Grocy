// Owner WP: P1-09
import "server-only";

import type { Clock } from "@/server/contracts";

import {
  SESSION_TOKEN_COOKIE_NAME_ACCESS,
  SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME,
  SESSION_TOKEN_EXPIRATION_SECONDS_REMEMBER_ME,
  SESSION_TOKEN_TYPE_ACCESS,
  type SessionTokenType,
} from "./constants";

/**
 * Session cookies, port of `BaseAuthMiddleware::SetSessionCookie` / `RemoveSessionCookie`:
 * `HttpOnly`, `SameSite=Lax`, `Path=/`; the access cookie lives until the browser session ends, the
 * remember-me cookie 180 days.
 */
export interface CookieChange {
  readonly name: string;
  readonly value: string;
  /** `undefined` = browser-session cookie. */
  readonly expires?: Date;
}

/** Collects the cookie changes of one request; the caller writes them to the response. */
export type CookieSink = (change: CookieChange) => void;

export function cookieName(tokenType: SessionTokenType): string {
  return tokenType === SESSION_TOKEN_TYPE_ACCESS
    ? SESSION_TOKEN_COOKIE_NAME_ACCESS
    : SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME;
}

/** Port of `SetSessionCookie`. */
export function sessionCookie(
  tokenType: SessionTokenType,
  token: string,
  clock: Clock,
): CookieChange {
  return tokenType === SESSION_TOKEN_TYPE_ACCESS
    ? { name: cookieName(tokenType), value: token }
    : {
        name: cookieName(tokenType),
        value: token,
        expires: new Date(
          clock.now().getTime() + SESSION_TOKEN_EXPIRATION_SECONDS_REMEMBER_ME * 1000,
        ),
      };
}

/** Port of `RemoveSessionCookie` (empty value, expired an hour ago). */
export function removedSessionCookie(tokenType: SessionTokenType, clock: Clock): CookieChange {
  return {
    name: cookieName(tokenType),
    value: "",
    expires: new Date(clock.now().getTime() - 3600 * 1000),
  };
}

/** Options for Next.js `cookies().set()`. */
export function nextCookieOptions(change: CookieChange) {
  return {
    name: change.name,
    value: change.value,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    ...(change.expires ? { expires: change.expires } : {}),
  };
}

/** A `Set-Cookie` header value (for responses built by hand). */
export function serializeCookie(change: CookieChange): string {
  const parts = [`${change.name}=${encodeURIComponent(change.value)}`];
  if (change.expires) parts.push(`Expires=${change.expires.toUTCString()}`);
  parts.push("Path=/", "HttpOnly", "SameSite=Lax");
  return parts.join("; ");
}

/** Cookie values by name from a `Cookie` request header. */
export function parseCookieHeader(header: string | null): Map<string, string> {
  const cookies = new Map<string, string>();
  for (const part of (header ?? "").split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    if (name === "" || cookies.has(name)) continue;
    const raw = part.slice(index + 1).trim();
    try {
      cookies.set(name, decodeURIComponent(raw));
    } catch {
      cookies.set(name, raw);
    }
  }
  return cookies;
}
