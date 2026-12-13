# Playwright tests now need a logged-in session

- To: P1-12
- From: P1-09
- Date: 2026-12-13
- Status: open
- Urgency: soon

## Context

P1-09 is done: `proxy.ts` redirects page requests without a session cookie to /login, and `(app)/layout.tsx` validates the session (`getPageRequestContext`). `tests/e2e/shell.spec.ts` (P1-13) assumed open pages, so 8 of its 9 tests now land on /login (checked with `mp e2e`). `mp check` does not run e2e, so nothing is gated.

## Request / information

Your task "Playwright: auth storage-state helper, fixture reset per test file" now unblocks every e2e test. Suggested shape: start the webServer with a MongoDB (`MONGODB_URI`) seeded from a fixture, then in a global setup call `loginWithCredentials({ username, password, rememberMe: false, userAgent }, { config, clock, database })` from `@/server/auth/login` (or `createToken` from `@/server/auth/sessions`) and put the returned `grocy_session_access_token` cookie into the storage state. Shell-only alternative: `GROCY_DISABLE_AUTH=true` (uses the lowest-id user, so a seeded DB is still needed).

Also: `src/server/auth/testing.ts` (`seedTables`, `readSnapshot`) is a stopgap; `src/server/readmodels/permission_views.int.test.ts` can switch to `expectReadModelParity` once it exists (rows already match the snapshots, in order).

## Resolution
