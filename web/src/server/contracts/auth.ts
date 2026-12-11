import "server-only";

import type { RequestUser } from "./request-context";

/**
 * Authentication provider contract (frozen after GATE-1, ADR-007). Implemented by P1-09
 * (`default`, `reverse-proxy`) and P6-02 (`ldap`). The provider is chosen by `AUTH_CLASS`; legacy PHP
 * class names are mapped (`Grocy\Middleware\Auth\DefaultAuthMiddleware` → `default`, …).
 *
 * Mode bypasses (dev/demo/prerelease/embedded/`DISABLE_AUTH` → default user) and the public routes
 * (`/`, `/login`) are handled by the auth module before a provider is asked, like
 * `BaseAuthMiddleware::__invoke`.
 */

/** Provider ids. */
export type AuthProviderId = "default" | "reverse-proxy" | "ldap";

/** What a provider may look at. Never log header or cookie values. */
export interface AuthRequestInfo {
  readonly url: URL;
  readonly headers: Headers;
  /** Cookie values by name. */
  readonly cookies: ReadonlyMap<string, string>;
  /**
   * The kind of route: `api` accepts API keys (legacy `ApiKeyAuthMiddleware`), `ical` also
   * accepts `?secret=` (route name `calendar-ical`), `page` uses the session cookie only.
   */
  readonly routeKind: "page" | "api" | "ical";
}

/** Port of a legacy `*AuthMiddleware`. */
export interface AuthProvider {
  readonly id: AuthProviderId;
  /**
   * Port of `AuthenticateRequest()`: the user the request belongs to, or `null`
   * (→ 401 on `/api`, redirect to `/login` on pages).
   */
  authenticateRequest(request: AuthRequestInfo): Promise<RequestUser | null>;
  /**
   * Credential check of `ProcessLogin()`: the user for these credentials, or `null` when they are
   * wrong. Session creation and cookies are shared code (P1-09), not part of the provider.
   * Omitted by providers without a login form (`reverse-proxy`).
   */
  verifyCredentials?(username: string, password: string): Promise<RequestUser | null>;
}
