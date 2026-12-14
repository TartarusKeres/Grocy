# P8-04a · Security smoke review: base version

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P2-01](P2-01-users-user-settings-permission-administration.md), [P2-09](P2-09-shopping-lists.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md), [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P5-02](P5-02-pages-users-permissions-sessions-user-settings.md) |
| Unblocks | [GATE-BASE](GATE-BASE-human-go-no-go-base-version.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P8-04 (ADR-011) |

## Goal

Make sure the base version is safe to run on a home server before it goes live.

## Owns (exclusive write scope)

- `web/tests/security/base/**`
- `migration-plan/reports/security-base.md`
- `web/vitest.config.ts` (adopted from P1-01, P1-12: P8-04a: run the security tests in web/tests/security/** (unit + integration projects))

## Read first

- `mp brief P8-04a` (includes PROTOCOL rules, dependency handoffs and notes)
- [P8-04](P8-04-security-review-permission-coverage.md) (parent)

## Tasks

- [x] Automated check that every base-version route handler and page enforces its permission (`mp ref api`, `mp ref ui-routes`).
- [x] Review session handling, cookie flags, CSRF exposure of cookie-authenticated API writes, XSS (sanitizer, `dangerouslySetInnerHTML`), reverse-proxy auth header trust. Report with findings and fixes as FIX WPs.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Report written; every high finding has a FIX WP or is fixed.

## Notes & pitfalls

## Handoff notes

**What exists**
- `migration-plan/reports/security-base.md`: verdict yellow, method, results, findings H1, M1-M3, L1-L3, FIX WPs.
- `web/tests/security/base/api-permissions.int.test.ts` (edge fixture): route inventory vs `reference/api-endpoints.md`, every route built with apiRoute/stub/dropped/fallback, no public API ops; every active operation 401 via the real P1-09 resolver (no cookie, forged cookie); every operation with a listed permission (plus by-barcode bookings) 403 without it and not 403 with all permissions; /api/objects writes per entity.
- `web/tests/security/base/page-auth.test.ts` (static): every page/route handler outside /api authenticates itself or is in an explicit list; user loaders keep UsersController checks; only Server Action is login.
- `web/tests/security/base/session-hardening.test.ts`: cookie flags, hashed tokens, JSON-only bodies, purifier.
- Adopted `web/vitest.config.ts`: `tests/security/**` added to the unit and integration projects.

**Findings handed off**
- FIX-006 (base): same-site CSRF on body-less POSTs (undo, merge, copy, recipe consume); reject Sec-Fetch-Site cross-site/same-site or foreign Origin in apiRoute().
- FIX-007 (C): login throttling, reverse-proxy header trust (trusted proxies, compose binding), Secure cookie flag, security headers.

**Tips for dependants**
- A new API route must be listed in reference/api-endpoints.md or in `UNLISTED_ROUTES`, or the inventory test fails. A new data page must call getPageRequestContext/requirePagePermission or be listed in page-auth.test.ts with a reason.
- If a route gains a dynamic permission check (like by-barcode), add it to `EXTRA_PERMISSION_CHECKS`.
- GATE-BASE does not depend on FIX-006: the human decides whether to go live before it lands.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-6290 · Security smoke review: API/page permission coverage tests, session/CSRF/XSS/proxy review, report, FIX-006/FIX-007
