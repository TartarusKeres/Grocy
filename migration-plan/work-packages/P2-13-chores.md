# P2-13 · Chores

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | B3 |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-01](P2-01-users-user-settings-permission-administration.md), [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md) |
| Unblocks | [P3-09](P3-09-api-chores.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Chore scheduling (all period types incl. adaptive), assignments, tracking with product consumption, undo, merge.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Battery and calendar references are dropped.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/chores/**`
- `web/src/server/readmodels/chores_assigned_users_resolved.ts`
- `web/src/server/readmodels/chores_current.ts`
- `web/src/server/readmodels/chores_execution_average_frequency.ts`
- `web/src/server/readmodels/chores_execution_timeline.ts`
- `web/src/server/readmodels/chores_execution_users_statistics.ts`
- `web/src/server/hooks/chores/cascade_chore_removal.ts`
- `web/src/server/hooks/chores/default_start_date_when_empty_INS.ts`
- `web/src/server/hooks/chores/default_start_date_when_empty_UPD.ts`
- `web/src/server/hooks/chores/cascade_chore_removal.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/chores/default_start_date.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/chores_assigned_users_resolved.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/chores_current.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/chores_execution_average_frequency.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/chores_execution_timeline.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/chores_execution_users_statistics.int.test.ts` (adopted from nobody: test next to owned file)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-13
- `services/ChoresService.php`
- `migration-plan/reference/legacy-schema.sql (chores_current ~79 lines)`
- `localization/chore_period_types.pot`
- `localization/chore_assignment_types.pot`

## Tasks

- [ ] Read models (next estimated execution per period type, rollover, track date only, due soon via `chores_due_soon_days`).
- [ ] `trackChore` (skipped, done by, scheduled time, consumes product when configured), `undoChoreExecution`, `calculateNextExecutionAssignment` (no-assignment, who-least-did-first, random, in-alphabetical-order), `mergeChores`, `getChoreDetails`, `getCurrent`.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `chores_assigned_users_resolved` (9 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `chores_current` (79 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `chores_execution_average_frequency` (8 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `chores_execution_timeline` (10 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `chores_execution_users_statistics` (11 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [ ] `chores.cascade_chore_removal` (AFTER DELETE, fire order 1/1) -> trigger-parity test
- [ ] `chores.default_start_date_when_empty_INS` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [ ] `chores.default_start_date_when_empty_UPD` (AFTER UPDATE, fire order 1/1) -> trigger-parity test

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Parity for every period type in `edge` at the frozen instant.

## Notes & pitfalls

- `random` assignment must use an injectable RNG for deterministic tests.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
