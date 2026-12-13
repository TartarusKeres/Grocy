# P3-09 · API: chores

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | B3 |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-13](P2-13-chores.md) |
| Unblocks | [P4-12](P4-12-chore-battery-calendar-cards.md), [P5-16](P5-16-pages-chores-overview-tracking-journal-list-form.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Chores API.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Integration tests against Next.js instead of PHP scenarios + golden files.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/chores/**`
- `oracle/golden/chores/**`
- `web/src/app/api/chores/[choreId]/execute/route.ts`
- `web/src/app/api/chores/[choreId]/merge/[choreIdToRemove]/route.ts`
- `web/src/app/api/chores/[choreId]/route.ts`
- `web/src/app/api/chores/executions/[executionId]/undo/route.ts`
- `web/src/app/api/chores/executions/calculate-next-assignments/route.ts`
- `web/src/app/api/chores/route.ts`
- `web/src/server/services/chores/api.ts` (adopted from P2-13: chores API request helpers and route tests next to owned routes)
- `web/src/app/api/chores/**/route.int.test.ts` (adopted from nobody: chores API request helpers and route tests next to owned routes)
- `web/src/app/api/chores/route.int.test.ts` (adopted from nobody: chores API request helpers and route tests next to owned routes)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-09
- `controllers/Api/ChoresApiController.php`

## Tasks

- [x] Current, details, execute, undo execution, calculate next assignments, merge.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/chores` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/chores/{choreId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/chores/{choreId}/execute` (CHORE_TRACK_EXECUTION) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/chores/executions/{executionId}/undo` (CHORE_UNDO_EXECUTION) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/chores/executions/calculate-next-assignments` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/chores/{choreIdToKeep}/merge/{choreIdToRemove}` (MASTER_DATA_EDIT) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/app/api/chores/**`, helpers in `web/src/server/services/chores/api.ts`)
- `GET /api/chores` → `getCurrent` (chores_current rows + `next_execution_assigned_user`), legacy `query[]`/`order`/`limit`/`offset` via `filterRows(…, { view: "chores_current" })`. Inactive chores are not listed (view behaviour).
- `GET /api/chores/{choreId}` → `getChoreDetails` (legacy keys).
- `POST /api/chores/{choreId}/execute` (CHORE_TRACK_EXECUTION) → `trackChore`, returns the new `chores_log` row. Body: `tracked_time` (ISO date or date-time, else now), `done_by` (non-empty, else current user), `skipped` (PHP boolean filter).
- `POST /api/chores/executions/{executionId}/undo` (CHORE_UNDO_EXECUTION) → `undoChoreExecution`, 204.
- `POST /api/chores/executions/calculate-next-assignments` → one chore (`chore_id`) or all, 204.
- `POST /api/chores/{choreIdToKeep}/merge/{choreIdToRemove}` (MASTER_DATA_EDIT) → `mergeChores`, 204; ids validated like PHP `FILTER_VALIDATE_INT`.
- `services/chores/api.ts`: `isIsoDateTime`, `trackChoreInput`, `calculateAssignmentsChoreId`, `phpValidateInt`, `getChoreExecution`, `allChoreIds`. Reuses `asGenericError`/`requirePathId`/`filterRows` from `@/server/services/stock/api`.

**Tests**: one `route.int.test.ts` per route on `edge` (25 tests): happy paths, body parsing, every legacy error message, 403s. Expected values checked against the live oracle.

**Decision** `p3-09-chores-api`: missing permission on execute/undo answers 403 (legacy 400, check inside try); non-integer path ids answer 400 with the not-found message (legacy 500 TypeError).

**Tips for dependants**
- Pages: the merge route works on the oracle (204, chore removed); P2-13's "did not merge" was a wrong path.
- Chore 4 (`random`) in `edge` makes assignment results non-deterministic: exclude it in assertions.
- POST tests need a `{}` body (P1-08 rejects an empty body with 400).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-f6cd · Chores API: six routes (current, details, execute, undo, calculate-next-assignments, merge) on P2-13's service, 25 integration tests checked against the oracle; decision p3-09-chores-api
- 2026-12-13 · agent-f6cd · Chores API: six routes (current, details, execute, undo, calculate-next-assignments, merge) on P2-13's service, 25 integration tests checked against the oracle; decision p3-09-chores-api
