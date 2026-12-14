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

- [ ] In `apiRoute()`, before authentication, reject POST/PUT/DELETE (403 `{"error_message": "Cross-origin request blocked"}`) when `Sec-Fetch-Site` is `cross-site` or `same-site`, or, when that header is absent, when an `Origin` header is present and its host differs from the request host (`X-Forwarded-Host` only if the config trusts the proxy; else `Host`). Requests without both headers (curl, tests, server-side fetch) pass. Keep GET/OPTIONS unchanged.
- [ ] Unit tests: same-origin, same-site sibling, cross-site, no headers, mismatched Origin; keep every existing route test green.
- [ ] Decide whether `GET /logout` should also refuse `Sec-Fetch-Site: cross-site|same-site` (legacy logs out on any GET; a cross-site logout is a nuisance, not a data change). Record the choice with `mp decide`.
- [ ] Check the app's own UI still works behind a reverse proxy (an e2e run of one write journey, e.g. `stock-journal.spec.ts` or `purchase.spec.ts`).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] `web/tests/security/base/api-permissions.int.test.ts` still passes.
- [ ] A body-less POST (e.g. `/api/stock/transactions/{id}/undo`) with `Sec-Fetch-Site: same-site` answers 403 and changes nothing.

## Notes & pitfalls

- Why: session cookies are `SameSite=Lax` (legacy), which blocks cross-site but not same-site requests. JSON-only bodies already stop HTML-form CSRF on routes that read a body, but these POSTs read none and are simple requests (no preflight): stock booking/transaction undo, product merge and copy, recipe consume and copy, chore merge and execution undo.
- Do not add CORS headers (ADR-011).

## Handoff notes

## Work log
