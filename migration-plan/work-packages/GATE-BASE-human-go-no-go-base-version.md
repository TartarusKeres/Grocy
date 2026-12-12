# GATE-BASE · Human go/no-go: base version live

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | S |
| Model | human |
| Effort | — |
| Release | base |
| Depends on | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-04a](P8-04a-security-smoke-review-base.md), [P7-03](P7-03-docker-compose-backups-upgrades.md), [P7-04a](P7-04a-deployment-guide-base.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | ADR-011 |

## Goal

Human decision: the base version runs on the home server and replaces day-to-day use of the PHP app for stock and shopping.

## Owns (exclusive write scope)

- `—`

## Read first

- `mp brief GATE-BASE` (includes PROTOCOL rules, dependency handoffs and notes)
- [RELEASES.md](../RELEASES.md)
- `migration-plan/reports/security-base.md`

## Tasks

- [ ] Deploy with `web/docs/deploy.md` on the home server.
- [ ] Walk through the P8-02a journeys by hand.
- [ ] Read the P8-04a report.
- [ ] Decide go/no-go; record the decision in the work log.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Decision recorded.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
