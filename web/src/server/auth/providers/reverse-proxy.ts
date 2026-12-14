// Owner WP: P1-09
// Owner WP: FIX-007 (trusted proxies)
import "server-only";

import { GrocyError, type AuthProvider } from "@/server/contracts";
import { phpTruthy } from "@/server/config";

import { parseTrustedProxies, peerAddress } from "../client-address";
import { createUser, findUserByUsername, toRequestUser } from "../users";

import type { ProviderDependencies } from "./default";

/**
 * Port of `ReverseProxyAuthMiddleware`: the username comes from the `REVERSE_PROXY_AUTH_HEADER`
 * request header (or, with `REVERSE_PROXY_AUTH_USE_ENV`, the server environment variable of that
 * name); unknown users are created with `DEFAULT_PERMISSIONS`. ADR-011: no API-key bypass.
 * Misconfiguration throws, like legacy (500), with the legacy messages.
 *
 * FIX-007: with `REVERSE_PROXY_AUTH_TRUSTED_PROXIES` set, a header from any other peer address is
 * ignored and the request is unauthenticated (401 / login redirect) instead of trusted.
 */
export function createReverseProxyProvider(
  deps: ProviderDependencies,
  env: Readonly<Record<string, string | undefined>> = process.env,
): AuthProvider {
  return {
    id: "reverse-proxy",
    async authenticateRequest(request) {
      const settings = deps.ctx.config.settings;
      const name = settings.REVERSE_PROXY_AUTH_HEADER;
      let username: string;
      if (phpTruthy(settings.REVERSE_PROXY_AUTH_USE_ENV)) {
        const value = env[name];
        if (value === undefined) {
          throw new GrocyError(
            `ReverseProxyAuthMiddleware: ${name} env variable is missing (could not be found in $_SERVER array)`,
          );
        }
        if (value.length === 0) {
          throw new GrocyError(`ReverseProxyAuthMiddleware: ${name} env variable is invalid`);
        }
        username = value;
      } else {
        const trusted = parseTrustedProxies(settings.REVERSE_PROXY_AUTH_TRUSTED_PROXIES);
        if (trusted !== null && !trusted.contains(peerAddress(request.headers) ?? "")) return null;
        const value = request.headers.get(name);
        if (value === null || value.length === 0) {
          throw new GrocyError(`ReverseProxyAuthMiddleware: ${name} header is missing or invalid`);
        }
        username = value;
      }
      const user =
        (await findUserByUsername(deps.ctx, username)) ??
        (await createUser(deps.ctx, username, "", "", ""));
      return toRequestUser(user);
    },
  };
}
