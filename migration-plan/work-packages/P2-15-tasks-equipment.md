# P2-15 · Tasks & equipment

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | S (< half a session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P2-16](P2-16-calendar-events-ical.md), [P3-10](P3-10-api-batteries-tasks.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P6-03](P6-03-demo-mode-demo-data-generator.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Tasks lifecycle and equipment helpers.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/tasks/**`
- `web/src/server/services/equipment/**`
- `web/src/server/readmodels/tasks_current.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-15
- `services/TasksService.php`
- `controllers/TasksController.php`
- `controllers/EquipmentController.php`

## Tasks

- [ ] `getCurrent`, `markTaskAsCompleted(doneTime)`, `undoTask`; equipment queries used by the equipment page.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `tasks_current` (5 SQL lines) -> parity test on `empty`, `demo`, `edge`

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
