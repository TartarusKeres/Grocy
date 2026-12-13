# Pages need a request context for the app shell

- To: P1-09
- From: P1-13
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

## Request / information

## Resolution

Done by P1-09 (2026-12-13): `loadShellData()` (adopted) reads `getPageAuthentication(false)` from `@/server/auth` (real user, resolved permissions, stored user settings; never redirects, since the root layout also renders /login). `(app)/layout.tsx` (adopted) calls `getPageRequestContext()` first, which redirects to /login when not authenticated. The hardcoded user 1 fallback is gone.
