// Owner WP: P1-09
import "server-only";

import type {
  AuthProvider,
  AuthRequestInfo,
  RequestContext,
  RequestUser,
} from "@/server/contracts";

import { removedSessionCookie, sessionCookie, type CookieSink } from "../cookies";
import { passwordNeedsRehash, verifyPassword } from "../passwords";
import {
  SESSION_TOKEN_COOKIE_NAME_ACCESS,
  SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME,
  SESSION_TOKEN_TYPE_ACCESS,
  SESSION_TOKEN_TYPE_REMEMBER_ME,
  createToken,
  getUserByToken,
  validateToken,
} from "../sessions";
import { findUserByUsername, toRequestUser } from "../users";
import { hashPassword } from "../passwords";
import { createRepository } from "@/server/db/repository";

/** What a provider needs besides the request. */
export interface ProviderDependencies {
  /** A pre-authentication context (database, clock, config; no user). */
  readonly ctx: RequestContext;
  /** Receives the session cookie changes. */
  readonly setCookie: CookieSink;
  /**
   * Whether a valid remember-me token may mint a new access token (legacy behaviour). Only where
   * the response can carry cookies (API route handlers); pages authenticate with the remember-me
   * token alone (decision `p1-09-page-remember-me`).
   */
  readonly canSetCookies: boolean;
  /** `GetClientUserAgent()`. */
  readonly userAgent: string;
}

/** Port of `SessionAuthMiddleware::AuthenticateRequest`. */
export async function authenticateSession(
  request: AuthRequestInfo,
  deps: ProviderDependencies,
): Promise<RequestUser | null> {
  const { ctx } = deps;
  const access = request.cookies.get(SESSION_TOKEN_COOKIE_NAME_ACCESS);
  if (access !== undefined && (await validateToken(ctx, SESSION_TOKEN_TYPE_ACCESS, access))) {
    const user = await getUserByToken(ctx, SESSION_TOKEN_TYPE_ACCESS, access);
    return user ? toRequestUser(user) : null;
  }
  // No valid access token: remove the cookie and check the remember-me token.
  if (access !== undefined && deps.canSetCookies) {
    deps.setCookie(removedSessionCookie(SESSION_TOKEN_TYPE_ACCESS, ctx.clock));
  }
  const rememberMe = request.cookies.get(SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME);
  if (
    rememberMe !== undefined &&
    (await validateToken(ctx, SESSION_TOKEN_TYPE_REMEMBER_ME, rememberMe))
  ) {
    const user = await getUserByToken(ctx, SESSION_TOKEN_TYPE_REMEMBER_ME, rememberMe);
    if (user) {
      if (deps.canSetCookies) {
        // New access token, and the remember-me cookie's lifetime is extended.
        const token = await createToken(ctx, SESSION_TOKEN_TYPE_ACCESS, user.id, deps.userAgent);
        deps.setCookie(sessionCookie(SESSION_TOKEN_TYPE_ACCESS, token, ctx.clock));
        deps.setCookie(sessionCookie(SESSION_TOKEN_TYPE_REMEMBER_ME, rememberMe, ctx.clock));
      }
      return toRequestUser(user);
    }
  }
  if (rememberMe !== undefined && deps.canSetCookies) {
    deps.setCookie(removedSessionCookie(SESSION_TOKEN_TYPE_REMEMBER_ME, ctx.clock));
  }
  return null;
}

/**
 * Port of `DefaultAuthMiddleware`: the session cookie, on pages and on `/api` (ADR-011: no API
 * keys). Credentials are checked against the `users` table.
 */
export function createDefaultProvider(deps: ProviderDependencies): AuthProvider {
  return {
    id: "default",
    authenticateRequest: (request) => authenticateSession(request, deps),
    async verifyCredentials(username, password) {
      // Port of the credential part of `DefaultAuthMiddleware::ProcessLogin`.
      if (username === "" || password === "") return null;
      const user = await findUserByUsername(deps.ctx, username);
      if (!user || !(await verifyPassword(password, user.password))) return null;
      if (user.password && passwordNeedsRehash(user.password)) {
        await createRepository(deps.ctx).update(
          "users",
          { id: user.id },
          { password: await hashPassword(password) },
        );
      }
      return toRequestUser(user);
    },
  };
}
