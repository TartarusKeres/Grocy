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

- [ ] Automated check that every base-version route handler and page enforces its permission (`mp ref api`, `mp ref ui-routes`).
- [ ] Review session handling, cookie flags, CSRF exposure of cookie-authenticated API writes, XSS (sanitizer, `dangerouslySetInnerHTML`), reverse-proxy auth header trust. Report with findings and fixes as FIX WPs.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Report written; every high finding has a FIX WP or is fixed.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
