# P8-04b · Security review & permission coverage (full)

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | [P8-04a](P8-04a-security-smoke-review-base.md), all P3, all P5 |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P8-04 (ADR-011) |

## Goal

Full security review and permission coverage for all releases.

## Owns (exclusive write scope)

- `web/tests/security/full/**`
- `migration-plan/reports/security.md`

## Read first

- `mp brief P8-04b` (includes PROTOCOL rules, dependency handoffs and notes)
- [P8-04](P8-04-security-review-permission-coverage.md) (parent)
- [P8-04a](P8-04a-security-smoke-review-base.md) report

## Tasks

- [ ] Extend the permission check to every route; review file uploads (P2-18), external lookup plugins (P2-17) and anything added since P8-04a.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Report written; every high finding has a FIX WP or is fixed.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
