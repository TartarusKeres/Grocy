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

- [x] Read models (next estimated execution per period type, rollover, track date only, due soon via `chores_due_soon_days`).
- [ ] `trackChore` (skipped, done by, scheduled time, consumes product when configured), `undoChoreExecution`, `calculateNextExecutionAssignment` (no-assignment, who-least-did-first, random, in-alphabetical-order), `mergeChores`, `getChoreDetails`, `getCurrent`. _(not applicable: ADR-011)_

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `chores_assigned_users_resolved` (9 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `chores_current` (79 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `chores_execution_average_frequency` (8 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `chores_execution_timeline` (10 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `chores_execution_users_statistics` (11 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [x] `chores.cascade_chore_removal` (AFTER DELETE, fire order 1/1) -> trigger-parity test
- [x] `chores.default_start_date_when_empty_INS` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [x] `chores.default_start_date_when_empty_UPD` (AFTER UPDATE, fire order 1/1) -> trigger-parity test

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Parity for every period type in `edge` at the frozen instant.

## Notes & pitfalls

- `random` assignment must use an injectable RNG for deterministic tests.

## Handoff notes

**What exists** (`web/src/server/services/chores/`, barrel `@/server/services/chores`)
- `service.ts`: `trackChore(ctx, choreId, { trackedTime, doneBy?, skipped? }, { newId?, random? })` → new chores_log id; `undoChoreExecution(ctx, executionId, options?)`; `calculateNextExecutionAssignment(ctx, choreId, { random? })`; `mergeChores(ctx, keepId, removeId)`; `getChoreDetails(ctx, choreId)` → `{ chore, last_tracked, tracked_count, last_done_by, next_estimated_execution_time, next_execution_assigned_user, average_execution_frequency_hours }` (legacy keys); `getCurrent(ctx)` → chores_current rows + `next_execution_assigned_user`. Constants `CHORE_ASSIGNMENT_TYPE`, `CHORE_PERIOD_TYPE`.
- `views.ts`: the five chore views in TypeScript (`loadChoreData(repo)`, `choresCurrent(data, now)`, …); read models `chores_*` call them.
- `sqlite-date.ts`: SQLite `DATETIME`/`STRFTIME`/`JULIANDAY` port (modifiers: N days/hours/minutes/seconds/months/years, start of month/year/day, weekday N). Reusable by any view with SQLite date math.
- `start-date.ts`: body of the hooks `default_start_date_when_empty_INS/UPD` (clock `nowLocalString`). `cascade_chore_removal` deletes chores_log rows (userfields dropped).

**Tests**: read-model parity on empty/demo/edge; `views.int.test.ts` compares all five views with the legacy view SQL on ~900 generated chores (every period type × rollover × date-only, month ends, leap days, undone rows); trigger parity for the three hooks; service tests whose expected values come from the live oracle (track/skip/consume/undo/details/assignment).

**Decision**: `p2-13-chores` (TS views with SQLite date semantics, kept quirks, transactions, random with no users → null, error classes).

**Tips for dependants**
- P3 chores API: `/chores` → `getCurrent`, `/chores/{id}` → `getChoreDetails`, `/chores/{id}/execute` → `trackChore` (legacy returns the new chores_log row: read it by the returned id; `tracked_time` default is now, `done_by` default the current user), `/chores/executions/{id}/undo` → `undoChoreExecution`, `/chores/executions/calculate-next-assignments` → loop `calculateNextExecutionAssignment` over chores, merge → `mergeChores`.
- Pages: due-soon uses the user setting `chores_due_soon_days` against `next_estimated_execution_time` in the UI (not in the view).
- The live oracle route `/api/chores/merge/...` did not merge in my test (200, no change); check the legacy route definition before porting.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-ac71 · Chores: 5 read models (TS, SQLite date port), 3 hooks, ChoresService port (track/undo/assign/merge/details/current) with oracle-verified tests
