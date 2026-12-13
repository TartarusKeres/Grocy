# P1-09 · Authentication, sessions, permissions & request context

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-03](P1-03-configuration-feature-flags-clock-logging.md), [P1-04](P1-04-mongodb-data-layer-core-connection-ids-transacti.md), [P1-06](P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md) |
| Unblocks | [P2-01](P2-01-users-user-settings-permission-administration.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P2-11](P2-11-recipes-operations.md), [P2-12](P2-12-meal-plan.md), [P2-13](P2-13-chores.md), [P2-17](P2-17-external-barcode-lookup-plugins.md), [P2-18](P2-18-files-image-processing.md), [P2-19](P2-19-grocycode-barcode-images.md), [P2-19a](P2-19a-grocycode-parse-format.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md), [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Byte-compatible auth: existing session cookies, API keys and password hashes keep working after import.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Fresh installs only: no compatibility with legacy session tokens, API keys or `$2y$` hashes. Hash with argon2id only.
- Dropped: API key service (header/query auth, `GROCY-API-KEY`, iCal secret), the LDAP stub, `demo`/`prerelease` modes.
- Kept: session cookies (access + remember-me), `default` and `reverse-proxy` providers, `DISABLE_AUTH`, request context, permission read models (snapshot parity still required).
- Acceptance "Imported legacy password hashes and API keys authenticate" is replaced by "login, logout, remember-me, reverse-proxy and DISABLE_AUTH are covered by integration tests".

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/auth/** (except providers/ldap/**)`
- `web/src/proxy.ts`
- `web/src/app/logout/route.ts`
- `web/src/server/readmodels/permission_tree.ts`
- `web/src/server/readmodels/user_permissions_resolved.ts`
- `web/src/server/readmodels/uihelper_user_permissions.ts`
- `web/src/server/readmodels/permission_tree.ts`
- `web/src/server/readmodels/uihelper_user_permissions.ts`
- `web/src/server/readmodels/user_permissions_resolved.ts`
- `web/src/server/api/context.ts` (adopted from P1-08: P1-08 note: wire the P1-09 resolver into apiRoute() and replace the 501-until-auth test)
- `web/src/server/api/route.test.ts` (adopted from P1-08: P1-08 note: wire the P1-09 resolver into apiRoute() and replace the 501-until-auth test)
- `web/src/components/layout/shell-data.ts` (adopted from P1-13, P4-03: P1-13 note: shell data from the real page request context instead of the hardcoded user 1)
- `web/src/app/(app)/layout.tsx` (adopted from P1-13: P1-13 note: authenticated layout must redirect unauthenticated requests to /login)
- `web/src/app/logout/route.int.test.ts` (adopted from nobody: P1-09's own tests for logout, proxy and the permission read models)
- `web/src/proxy.test.ts` (adopted from nobody: P1-09's own tests for logout, proxy and the permission read models)
- `web/src/server/readmodels/permission_views.int.test.ts` (adopted from nobody: P1-09's own tests for logout, proxy and the permission read models)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-09
- `middleware/Auth/*.php`
- `services/SessionService.php`
- `services/ApiKeyService.php`
- `controllers/Users/User.php`
- `controllers/LoginController.php`
- `migration-plan/decisions/ADR-007-authentication.md`
- `migration-plan/reference/permissions.md`

## Tasks

- [x] Session service: token generation, storage as hash in `sessions` (same hashing as legacy so imported sessions remain valid), access (10 days, browser-session cookie) and remember-me (180 days) tokens, cookie names `grocy_session_access_token` / `grocy_session_remember_me_token`, `HttpOnly`, `SameSite=Lax`, `last_used` updates, expiry.
- [ ] API key service: `GROCY-API-KEY` header **or** query parameter, special-purpose key type `special-purpose-calendar-ical` accepted via `?secret=` on the iCal route only, `last_used` updates, create/remove, `GetOrCreateApiKey`. _(not applicable: ADR-011)_
- [x] Password hashing: verify legacy `$argon2id$` and `$2y$` (bcrypt) hashes, hash new passwords with argon2id, rehash on login when needed (port of `password_needs_rehash`).
- [ ] Auth providers behind the `AuthProvider` contract: `default` (session cookie for pages; session or API key for `/api`), `reverse-proxy` (`REVERSE_PROXY_AUTH_HEADER` / env variant, auto-create user), `ldap` stub delegating to P6-02. Provider chosen by `AUTH_CLASS` (accept legacy PHP class names and map them). _(not applicable: ADR-011)_
- [x] Modes: `DISABLE_AUTH`, `dev`/`demo`/`prerelease` and embedded mode use the default (first) user without authentication.
- [ ] Request context: current user id/username/picture, permissions, locale (via P1-10), stored in AsyncLocalStorage; helpers `getCurrentUser()`, `requirePermission(PERMISSION.X)`, `hasPermission()`. _(not applicable: ADR-011)_
- [x] Permission read models `permission_tree`, `user_permissions_resolved`, `uihelper_user_permissions` (recursive hierarchy).
- [x] `proxy.ts` (Next.js middleware): cheap cookie-presence redirect of pages to `/login` (real validation happens server-side in layouts/route wrapper); public routes `/`, `/login`, static assets.
- [x] `/logout` route (delete tokens + cookies, redirect to `/login` or to the reverse-proxy logout target).
- [x] `processLogin(username, password, rememberMe)` server function used by the login page (P5-01).

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `permission_tree` (12 SQL lines, recursive) -> parity test on `empty`, `demo`, `edge`
- [x] `uihelper_user_permissions` (15 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `user_permissions_resolved` (8 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /logout` -> `logout/route.ts`

## Out of scope

- Login page UI (P5-01)
- LDAP provider (P6-02)
- User/permission administration (P2-01)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [ ] Imported legacy password hashes and API keys authenticate (tested with `oracle/fixtures/*`). _(not applicable: ADR-011)_
- [x] Permission resolution parity with `views/user_permissions_resolved.json` snapshots.
- [x] All auth modes covered by integration tests.

## Notes & pitfalls

- Never rely on `proxy.ts` alone for authorization; every route/page validates server-side.

## Handoff notes

**What exists** (`web/src/server/auth/`, barrel `@/server/auth`)
- `authenticate.ts`: `authenticate({ request, isPublic?, canSetCookies, config?, clock?, database? })` → `{ ctx, cookies }` (port of BaseAuthMiddleware + provider); `buildRequestContext`.
- `api-context.ts`: `resolveApiRequestContext` (wired into `apiRoute()` via adopted `server/api/context.ts`), `createApiContextResolver({ ..., writeCookies })` for tests. 401 `Unauthorized` when not authenticated; `public` mode lets anonymous through.
- `page-context.ts`: `getPageRequestContext()` (redirects to /login), `getPublicPageRequestContext()`, `getPageAuthentication(isPublic)` (no redirect), `requirePagePermission(PERMISSION.X)` (→ `forbidden()`). Memoised per request with React `cache`.
- `permissions.ts`: `resolveUserPermissions(ctx, userId)`, `hasPermission`, `hasPermissions`, `requirePermission` (throws `PermissionMissingError`), `getCurrentUser` (default to the ALS context).
- `login.ts`: `processLogin(username, password, rememberMe)` (Server Function / route handler; sets cookies), `loginWithCredentials(input, env)`, `logoutSession(cookies, env)`.
- `sessions.ts` (SessionService port: `createToken`, `deleteToken`, `validateToken`, `getUserByToken`, `getDefaultUser`, `hashToken`), `constants.ts`, `cookies.ts`, `passwords.ts` (argon2id with PHP defaults m=65536,t=4,p=1), `users.ts` (`toRequestUser`, `getUserDisplayName`, `createUser` = UsersService::CreateUser incl. DEFAULT_PERMISSIONS), `user-settings.ts` (GetUserSetting reader), `modes.ts` (`isAuthBypassed`), `providers/` (`default`, `reverse-proxy`), `permission-views.ts`.
- Read models `permission_tree`, `user_permissions_resolved`, `uihelper_user_permissions`: computed in TS, row-for-row parity incl. order on empty/demo/edge.
- `src/proxy.ts` (cookie-presence redirect), `app/logout/route.ts`. Adopted: `server/api/context.ts`, `server/api/route.test.ts` (501 test → 401), `components/layout/shell-data.ts` (real user/permissions/settings, no fallback user), `app/(app)/layout.tsx` (calls `getPageRequestContext()`).

**Deviations / decisions** (`mp decide`): `p1-09-page-remember-me` (pages accept remember-me without minting; API renews), `p1-09-bypass-default-user`, `p1-09-logout-expires-cookies`, `p1-09-permission-views-order`, `p1-09-proxy-scope`. ADR-011: no API keys, no bcrypt, no LDAP; `ical` = `default`. Locale is `DEFAULT_LOCALE` (English only).

**Gaps**
- e2e: `tests/e2e/shell.spec.ts` now lands on /login (8/9 fail under `mp e2e`); needs P1-12's Playwright auth helper + seeded MongoDB (note P1-12 e2e-needs-a-session).
- `server/auth/testing.ts` (`seedTables`) is a stopgap until P1-12's `seedFixture`/`expectReadModelParity`.

**Tips for dependants**
- Pages: `const ctx = await requirePagePermission(PERMISSION.STOCK)` in each page (layouts do not re-run on client navigation). Pass `ctx` to services.
- API routes: nothing to do; `apiRoute({ GET: { permission, handler } })` authenticates.
- P2-01 owns user admin; reuse `createUser`/`hashPassword`/`getUserDisplayName` from here. P5-01: see note login-api.
- Reverse-proxy misconfiguration throws `GrocyError` with the legacy message (500).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-4db4 · Auth (sessions, login/logout, default + reverse-proxy providers, bypass modes), request context for API and pages, permission read models with snapshot parity, proxy.ts, app shell wired to the real user
- 2026-12-13 · agent-4db4 · Auth (sessions, login/logout, default + reverse-proxy providers, bypass modes), request context for API and pages, permission read models with snapshot parity, proxy.ts, app shell wired to the real user
