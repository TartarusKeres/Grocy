# FIX-006 · Reject cross-origin writes to the cookie-authenticated API

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P1-08 (`apiRoute`), finding H1 of P8-04a (`reports/security-base.md`) |

## Goal

A page on another origin of the same site (another app on a sibling subdomain or another port of the home server) cannot make a logged-in browser change Grocy data.

## Owns (exclusive write scope)

- `web/src/server/api/route.ts`
- `web/src/server/api/route.test.ts`
- `web/src/server/api/csrf.ts`
- `web/src/server/api/csrf.test.ts`
- `web/src/app/logout/route.ts`
- `web/src/app/logout/route.int.test.ts`

## Read first

- `migration-plan/reports/security-base.md` (finding H1)
- `web/src/server/api/route.ts`, `web/src/server/api/body.ts`, `web/src/server/auth/cookies.ts`
- `mp nextdoc csrf` / `mp nextdoc server actions security` (Server Actions already compare Origin and Host)

## Tasks

- [x] In `apiRoute()`, before authentication, reject POST/PUT/DELETE (403 `{"error_message": "Cross-origin request blocked"}`) when `Sec-Fetch-Site` is `cross-site` or `same-site`, or, when that header is absent, when an `Origin` header is present and its host differs from the request host (`X-Forwarded-Host` only if the config trusts the proxy; else `Host`). Requests without both headers (curl, tests, server-side fetch) pass. Keep GET/OPTIONS unchanged.
- [x] Unit tests: same-origin, same-site sibling, cross-site, no headers, mismatched Origin; keep every existing route test green.
- [x] Decide whether `GET /logout` should also refuse `Sec-Fetch-Site: cross-site|same-site` (legacy logs out on any GET; a cross-site logout is a nuisance, not a data change). Record the choice with `mp decide`.
- [x] Check the app's own UI still works behind a reverse proxy (an e2e run of one write journey, e.g. `stock-journal.spec.ts` or `purchase.spec.ts`).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] `web/tests/security/base/api-permissions.int.test.ts` still passes.
- [x] A body-less POST (e.g. `/api/stock/transactions/{id}/undo`) with `Sec-Fetch-Site: same-site` answers 403 and changes nothing.

## Notes & pitfalls

- Why: session cookies are `SameSite=Lax` (legacy), which blocks cross-site but not same-site requests. JSON-only bodies already stop HTML-form CSRF on routes that read a body, but these POSTs read none and are simple requests (no preflight): stock booking/transaction undo, product merge and copy, recipe consume and copy, chore merge and execution undo.
- Do not add CORS headers (ADR-011).

## Handoff notes

**What exists**
- `web/src/server/api/csrf.ts`: `isForeignOrigin(request)` (Sec-Fetch-Site cross-site/same-site; without it, an Origin whose host is not Host or an X-Forwarded-Host entry; "null"/non-http Origin is foreign; no headers = not foreign) and `isCrossOriginWrite(request)` (POST/PUT/DELETE/PATCH + foreign). `CROSS_ORIGIN_BLOCKED` = "Cross-origin request blocked".
- `apiRoute()` (`route.ts`) answers 403 `{"error_message":"Cross-origin request blocked"}` before authentication for cross-origin writes. GET/OPTIONS unchanged. Tests in `csrf.test.ts` and `route.test.ts` (body-less POST to the undo path, handler and context resolver never called).
- `GET /logout` from another origin redirects to / without deleting the session (`route.int.test.ts`).

**Decisions**
- `fix-006-forwarded-host`: X-Forwarded-Host trusted without a proxy setting (a foreign page cannot set it without a preflight).
- `fix-006-logout-cross-origin`: cross/same-site logout keeps the session (deliberate difference from legacy, finding L1).

**Verified**
- `stock-journal.spec.ts` (undo write journey) passes through a Host-rewriting reverse proxy (dev server behind a Node proxy on :8088 with X-Forwarded-Host). Logged-in POSTs via the proxy: Sec-Fetch-Site same-site/cross-site and a foreign Origin answer 403; same-origin reaches the service.

**Tips**
- Server-side callers of the API (fetch from RSC, scripts) pass as long as they send neither Sec-Fetch-Site nor a foreign Origin.
- Testing the dev server behind a proxy needs WebSocket upgrade forwarding, or the page never hydrates (HMR).
- Server Actions keep Next.js's own Origin/Host check; this guard covers only `apiRoute()` handlers.

## Work log

- 2026-12-14 · agent-f7c5 · apiRoute rejects cross-origin POST/PUT/DELETE (Sec-Fetch-Site / Origin vs Host+X-Forwarded-Host) with 403; cross-origin GET /logout keeps the session; e2e undo journey verified behind a Host-rewriting proxy
