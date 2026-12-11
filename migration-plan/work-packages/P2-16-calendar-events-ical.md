# P2-16 · Calendar events & iCal

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M (about one session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-12](P2-12-meal-plan.md), [P2-13](P2-13-chores.md), [P2-14](P2-14-batteries.md), [P2-15](P2-15-tasks-equipment.md) |
| Unblocks | [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P3-13](P3-13-api-calendar-ical.md), [P6-03](P6-03-demo-mode-demo-data-generator.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Unified calendar events and the iCal feed.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/calendar/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-16
- `services/CalendarService.php`
- `controllers/Api/CalendarApiController.php`

## Tasks

- [ ] `getEvents()` (products due, tasks, chores, batteries, meal plan; localized titles; per-user colors), iCal generation with `ical-generator` matching the legacy `eluceo/ical` output semantics, sharing-link creation (special-purpose API key).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Parsed iCal events equal legacy for `demo` fixture.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
