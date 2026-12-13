// Owner WP: P1-09
import "server-only";

/** Session constants of `SessionService` (services/SessionService.php). No dependencies: `proxy.ts` imports them. */

export const SESSION_TOKEN_TYPE_ACCESS = 1;
export const SESSION_TOKEN_TYPE_REMEMBER_ME = 2;
export type SessionTokenType =
  typeof SESSION_TOKEN_TYPE_ACCESS | typeof SESSION_TOKEN_TYPE_REMEMBER_ME;

export const SESSION_TOKEN_COOKIE_NAME_ACCESS = "grocy_session_access_token";
export const SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME = "grocy_session_remember_me_token";
/** 10 days. */
export const SESSION_TOKEN_EXPIRATION_SECONDS_ACCESS = 864000;
/** 180 days. */
export const SESSION_TOKEN_EXPIRATION_SECONDS_REMEMBER_ME = 15552000;
