// Owner WP: P1-09
import "server-only";

/**
 * Authentication, sessions and permissions (ADR-007, ADR-011). Pages: `getPageRequestContext()`,
 * `requirePagePermission()`. API routes: `apiRoute()` uses `resolveApiRequestContext`. Login page:
 * `processLogin()`. Services: `requirePermission()`, `hasPermission()`, `getCurrentUser()`.
 */
export { createApiContextResolver, resolveApiRequestContext } from "./api-context";
export { authenticate, buildRequestContext } from "./authenticate";
export { isAuthBypassed } from "./modes";
export { loginWithCredentials, logoutSession, processLogin } from "./login";
export {
  getPageAuthentication,
  getPageRequestContext,
  getPublicPageRequestContext,
  requirePagePermission,
} from "./page-context";
export { hashPassword, passwordNeedsRehash, verifyPassword } from "./passwords";
export {
  getCurrentUser,
  hasPermission,
  hasPermissions,
  requirePermission,
  resolveUserPermissions,
} from "./permissions";
export {
  SESSION_TOKEN_COOKIE_NAME_ACCESS,
  SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME,
  SESSION_TOKEN_TYPE_ACCESS,
  SESSION_TOKEN_TYPE_REMEMBER_ME,
} from "./sessions";
export { createUserSettingsReader } from "./user-settings";
export { createUser, getUserDisplayName, toRequestUser } from "./users";
