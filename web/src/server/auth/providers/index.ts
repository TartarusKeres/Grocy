// Owner WP: P1-09
import "server-only";

import { authProviderName } from "@/server/config";
import { GrocyError, type AuthProvider } from "@/server/contracts";

import { createDefaultProvider, type ProviderDependencies } from "./default";
import { createReverseProxyProvider } from "./reverse-proxy";

export type { ProviderDependencies } from "./default";

/** The provider `AUTH_CLASS` selects (legacy PHP class names are mapped by P1-03). */
export function createAuthProvider(deps: ProviderDependencies): AuthProvider {
  const authClass = deps.ctx.config.settings.AUTH_CLASS;
  switch (authProviderName(authClass)) {
    case "default":
      return createDefaultProvider(deps);
    case "reverse-proxy":
      return createReverseProxyProvider(deps);
    default:
      // P1-03 refuses to start with an unknown AUTH_CLASS; LDAP is dropped (ADR-011).
      throw new GrocyError(`Configured AUTH_CLASS "${authClass}" does not exist`);
  }
}
