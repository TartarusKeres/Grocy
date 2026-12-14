// Owner WP: P2-21
import "server-only";

import { authProviderName } from "@/server/config";
import type { RequestContext, SettingName } from "@/server/contracts";

/**
 * Port of `SystemApiController::GetConfig`: every `GROCY_*` constant without the prefix, except
 * the ones legacy unsets. Settings keep their raw values (strings from overrides stay strings).
 */

/** Settings legacy removes from `/api/system/config`. */
export const HIDDEN_CONFIG_SETTINGS: readonly SettingName[] = [
  "REVERSE_PROXY_AUTH_HEADER",
  "REVERSE_PROXY_AUTH_USE_ENV",
  "REVERSE_PROXY_AUTH_TRUSTED_PROXIES",
  "LDAP_ADDRESS",
  "LDAP_BASE_DN",
  "LDAP_BIND_DN",
  "LDAP_BIND_PW",
  "LDAP_USER_FILTER",
  "LDAP_UID_ATTR",
];

/**
 * The exposed config: settings in `config-dist.php` order, then the request-time constants legacy
 * defines that are not unset: `LOCALE` (LocaleMiddleware) and `EXTERNALLY_MANAGED_AUTHENTICATION`
 * (only with reverse-proxy auth). `AUTHENTICATED`, `DATAPATH`, `IS_EMBEDDED_INSTALL` and `USER_*`
 * are unset by legacy.
 */
export function getExposedConfig(ctx: RequestContext): Record<string, unknown> {
  const hidden = new Set<string>(HIDDEN_CONFIG_SETTINGS);
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(ctx.config.settings)) {
    if (!hidden.has(name)) result[name] = value;
  }
  result.LOCALE = ctx.locale;
  if (authProviderName(ctx.config.settings.AUTH_CLASS) === "reverse-proxy") {
    result.EXTERNALLY_MANAGED_AUTHENTICATION = true;
  }
  return result;
}
