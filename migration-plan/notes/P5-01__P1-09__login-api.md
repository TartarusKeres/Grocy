# processLogin() for the login page

- To: P5-01
- From: P1-09
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

P1-09 is done and provides the login backend.

## Request / information

`processLogin(username, password, rememberMe)` from `@/server/auth`: call it from a Server Function or route handler (it sets the session cookies through `next/headers`). Returns false on wrong or empty credentials; legacy then redirects to `/login?invalid=true`, on success to `/`. Decoding the legacy `password_base64` field is the caller's job. With the reverse-proxy provider it throws `Not implemented`, like legacy. `/logout` is done (`app/logout/route.ts`). Use `getPublicPageRequestContext()` on /login.

## Resolution

Done by P5-01: `loginAction` (Server Action, `web/src/features/system/login-action.ts`) calls `processLogin` and redirects to `/` or `/login?invalid=true`; `/login` calls `getPublicPageRequestContext()`. Verified end to end in `web/tests/e2e/system.spec.ts`.
