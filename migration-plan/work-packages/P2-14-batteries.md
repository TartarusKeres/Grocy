# P2-14 · Batteries

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** batteries are dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | S |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Battery charge cycle tracking.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/batteries/**`
- `web/src/server/readmodels/batteries_current.ts`
- `web/src/server/hooks/batteries/cascade_battery_removal.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-14
- `services/BatteriesService.php`

## Tasks

- [ ] `getCurrent`, `getBatteryDetails`, `trackChargeCycle`, `undoChargeCycle`.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `batteries_current` (16 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [ ] `batteries.cascade_battery_removal` (AFTER DELETE, fire order 1/1) -> trigger-parity test

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
