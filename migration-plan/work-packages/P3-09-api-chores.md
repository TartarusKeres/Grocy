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

- [ ] Current, details, execute, undo execution, calculate next assignments, merge.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/chores` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/chores/{choreId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/chores/{choreId}/execute` (CHORE_TRACK_EXECUTION) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/chores/executions/{executionId}/undo` (CHORE_UNDO_EXECUTION) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/chores/executions/calculate-next-assignments` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/chores/{choreIdToKeep}/merge/{choreIdToRemove}` (MASTER_DATA_EDIT) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
