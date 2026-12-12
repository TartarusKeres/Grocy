# P3-10 · API: batteries & tasks

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** batteries and tasks are dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | [P8-03](P8-03-performance-large-datasets.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Batteries and tasks API.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/batteries/**`
- `oracle/golden/batteries/**`
- `oracle/scenarios/tasks/**`
- `oracle/golden/tasks/**`
- `web/src/app/api/batteries/[batteryId]/charge/route.ts`
- `web/src/app/api/batteries/[batteryId]/route.ts`
- `web/src/app/api/batteries/charge-cycles/[chargeCycleId]/undo/route.ts`
- `web/src/app/api/batteries/route.ts`
- `web/src/app/api/tasks/[taskId]/complete/route.ts`
- `web/src/app/api/tasks/[taskId]/undo/route.ts`
- `web/src/app/api/tasks/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-10
- `controllers/Api/BatteriesApiController.php`
- `controllers/Api/TasksApiController.php`

## Tasks

- [ ] Batteries current/details/charge/undo; tasks current/complete/undo.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/batteries` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/batteries/{batteryId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/batteries/{batteryId}/charge` (BATTERIES_TRACK_CHARGE_CYCLE) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/batteries/charge-cycles/{chargeCycleId}/undo` (BATTERIES_UNDO_CHARGE_CYCLE) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/tasks` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/tasks/{taskId}/complete` (TASKS_MARK_COMPLETED) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/tasks/{taskId}/undo` (TASKS_UNDO_EXECUTION) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
