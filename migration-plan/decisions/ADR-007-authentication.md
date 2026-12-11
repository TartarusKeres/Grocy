# ADR-007: Custom, compatible authentication

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session)
- Affects WPs: P1-09, P5-01, P5-02, P6-02, P7-01

## Context

Legacy auth consists of:

- user passwords hashed with PHP `password_hash` (argon2id; older installs may have bcrypt `$2y$`);
- session tokens stored hashed in `sessions`, with cookies `grocy_session_access_token` (10 days, browser-session cookie) and `grocy_session_remember_me_token` (180 days);
- API keys in `api_keys`, sent in the `GROCY-API-KEY` header or query parameter, plus a special-purpose iCal key passed as `?secret=`;
- pluggable middlewares: Default, ReverseProxy and LDAP;
- modes that bypass auth: `DISABLE_AUTH`, dev, demo, prerelease and embedded.

## Decision

- Implement auth ourselves in `src/server/auth/**` (P1-09), behind an `AuthProvider` interface. **Do not use Auth.js/NextAuth or other auth frameworks.** They cannot reuse the legacy session and API key tables or the cookie semantics, and they add nothing that is needed here.
- **Imported users must be able to log in with their old passwords. Existing API keys and, ideally, existing sessions must keep working.** Use argon2 verification of PHC strings from PHP (`@node-rs/argon2` or `argon2`) and `bcryptjs` for `$2y$`. Rehash on login.
- `AUTH_CLASS` accepts the legacy PHP class names and maps them:

  | Legacy class | Provider |
  |---|---|
  | `Grocy\Middleware\Auth\DefaultAuthMiddleware` | `default` |
  | `…\ReverseProxyAuthMiddleware` | `reverse-proxy` |
  | `…\LdapAuthMiddleware` | `ldap` |

  Custom PHP auth classes are not supported; the server fails to start with a clear message.
- Next.js `proxy.ts` (middleware) only does a cheap redirect when the cookie is missing. Real validation happens in the API route wrapper and in server layouts and pages. This is defence in depth: never trust the proxy alone.
- Permission checks use the legacy permission names and hierarchy ([reference/permissions.md](../reference/permissions.md)).

## Consequences

- Security review (P8-04) must cover CSRF. Legacy API writes accept cookie authentication with `SameSite=Lax` and have no CSRF token. Keeping that is required for compatibility; P8-04 proposes mitigations that do not break clients.
