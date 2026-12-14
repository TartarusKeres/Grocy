// Owner WP: P1-09
// Owner WP: FIX-007 (login throttling, Secure cookies)
import "server-only";

import { cookies, headers } from "next/headers";

import { clock as processClock } from "@/server/clock";
import { getConfig } from "@/server/config";
import { GrocyError, type Clock, type Config } from "@/server/contracts";
import { databaseNameFor } from "@/server/db/connection";
import { createSystemContext } from "@/server/db/context";

import { clientAddress, parseTrustedProxies } from "./client-address";
import {
  isSecureRequest,
  nextCookieOptions,
  removedSessionCookie,
  sessionCookie,
  type CookieChange,
} from "./cookies";
import { loginThrottle, loginThrottleKeys, type LoginThrottle } from "./login-throttle";
import { createAuthProvider } from "./providers";
import {
  SESSION_TOKEN_COOKIE_NAME_ACCESS,
  SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME,
  SESSION_TOKEN_TYPE_ACCESS,
  SESSION_TOKEN_TYPE_REMEMBER_ME,
  createToken,
  deleteToken,
} from "./sessions";

/** Shared options of the login and logout functions. */
export interface SessionEnvironment {
  readonly config?: Config;
  readonly clock?: Clock;
  readonly database?: string;
  /** Failed-login throttle (FIX-007); defaults to the process-wide one. */
  readonly throttle?: LoginThrottle;
}

function systemContext(env: SessionEnvironment) {
  const config = env.config ?? getConfig();
  return createSystemContext({
    config,
    clock: env.clock ?? processClock,
    database: env.database ?? databaseNameFor(config),
  });
}

export interface LoginInput {
  readonly username: string;
  readonly password: string;
  readonly rememberMe: boolean;
  /** `GetClientUserAgent()`: the User-Agent header, else `unknown`. */
  readonly userAgent: string;
  /** Client address for the per-address throttle (FIX-007); `null` = unknown. */
  readonly clientAddress?: string | null;
}

/**
 * Port of `DefaultAuthMiddleware::ProcessLogin` without the cookie I/O: checks the credentials
 * (rehashing the password when needed), creates the access token and, with remember-me, the
 * remember-me token. `ok: false` for wrong credentials. Providers without a login form
 * (`reverse-proxy`) throw `Not implemented`, like legacy.
 *
 * FIX-007: failed attempts are throttled per username and client address (`login-throttle.ts`);
 * a throttled attempt is refused without checking the password (`ok: false, throttled: true`).
 */
export async function loginWithCredentials(
  input: LoginInput,
  env: SessionEnvironment = {},
): Promise<{ ok: boolean; cookies: CookieChange[]; throttled?: boolean }> {
  const ctx = systemContext(env);
  const provider = createAuthProvider({
    ctx,
    setCookie: () => undefined,
    canSetCookies: false,
    userAgent: input.userAgent,
  });
  if (!provider.verifyCredentials) throw new GrocyError("Not implemented");
  const throttle = env.throttle ?? loginThrottle;
  const keys = loginThrottleKeys(input.username, input.clientAddress ?? null);
  if (throttle.begin(keys) > 0) return { ok: false, cookies: [], throttled: true };
  const user = await provider.verifyCredentials(input.username, input.password);
  if (!user) return { ok: false, cookies: [] };
  throttle.succeed(keys);
  const access = await createToken(ctx, SESSION_TOKEN_TYPE_ACCESS, user.id, input.userAgent);
  const changes = [sessionCookie(SESSION_TOKEN_TYPE_ACCESS, access, ctx.clock)];
  if (input.rememberMe) {
    const rememberMe = await createToken(
      ctx,
      SESSION_TOKEN_TYPE_REMEMBER_ME,
      user.id,
      input.userAgent,
    );
    changes.push(sessionCookie(SESSION_TOKEN_TYPE_REMEMBER_ME, rememberMe, ctx.clock));
  }
  return { ok: true, cookies: changes };
}

/**
 * `processLogin()` for the login page (P5-01), to call from a Server Function or route handler:
 * checks the credentials and sets the session cookies. Returns false for wrong credentials
 * (legacy then redirects to `/login?invalid=true`; on success to `/`).
 */
export async function processLogin(
  username: string,
  password: string,
  rememberMe: boolean,
): Promise<boolean> {
  const requestHeaders = new Headers(await headers());
  const userAgent = requestHeaders.get("user-agent") ?? "unknown";
  const trusted = parseTrustedProxies(getConfig().settings.REVERSE_PROXY_AUTH_TRUSTED_PROXIES);
  const result = await loginWithCredentials({
    username,
    password,
    rememberMe,
    userAgent,
    clientAddress: clientAddress(requestHeaders, trusted),
  });
  const secure = isSecureRequest(requestHeaders);
  const jar = await cookies();
  for (const change of result.cookies) jar.set(nextCookieOptions(change, secure));
  return result.ok;
}

/**
 * Port of `LoginController::Logout` without the response: deletes the access token and, when its
 * cookie is present, the remember-me token. Also expires both cookies (legacy left them in place;
 * they were then rejected and removed on the next request).
 */
export async function logoutSession(
  requestCookies: ReadonlyMap<string, string>,
  env: SessionEnvironment = {},
): Promise<CookieChange[]> {
  const ctx = systemContext(env);
  const changes: CookieChange[] = [];
  const access = requestCookies.get(SESSION_TOKEN_COOKIE_NAME_ACCESS);
  if (access !== undefined) {
    await deleteToken(ctx, SESSION_TOKEN_TYPE_ACCESS, access);
    changes.push(removedSessionCookie(SESSION_TOKEN_TYPE_ACCESS, ctx.clock));
  }
  const rememberMe = requestCookies.get(SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME);
  if (rememberMe !== undefined) {
    await deleteToken(ctx, SESSION_TOKEN_TYPE_REMEMBER_ME, rememberMe);
    changes.push(removedSessionCookie(SESSION_TOKEN_TYPE_REMEMBER_ME, ctx.clock));
  }
  return changes;
}
