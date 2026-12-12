# P8-02b · E2E journeys: upgrades

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
| Release | C |
| Depends on | [P8-02a](P8-02a-e2e-journeys-base.md), all P5 |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P8-02 (ADR-011) |

## Goal

End-to-end journeys for the upgrade releases.

## Owns (exclusive write scope)

- `web/tests/e2e/journeys/upgrades/**`

## Read first

- `mp brief P8-02b` (includes PROTOCOL rules, dependency handoffs and notes)
- [P8-02](P8-02-cross-domain-e2e-journeys.md) (parent)

## Tasks

- [ ] Journeys: recipe with nested recipe → meal plan → consume; chore with product consumption; product picture upload; camera/external lookup flow (mocked).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] All journeys green in CI.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
