# GATE-1 · Human review: contracts, stubs and ADRs

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | S (< half a session) |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| Unblocks | all P2 |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

> **Human gate.** Agents never claim this row; the human orchestrator sets it to `done`.

## Goal

The human orchestrator reviews the frozen contracts and the stub skeleton before Phase 2 fans out to many agents.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- (none)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to GATE-1
- `web/src/server/contracts/**`
- `migration-plan/decisions/*`

## Tasks

- [ ] Review contracts and directory layout.
- [ ] Accept or amend ADRs (status Proposed -> Accepted).
- [ ] Set STATUS row to done (or file FIX WPs).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] STATUS row set to `done` by the human.

## Notes & pitfalls

- Agents never claim GATE rows.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
