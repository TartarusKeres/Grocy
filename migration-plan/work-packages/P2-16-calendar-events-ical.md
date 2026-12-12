# P2-16 · Calendar events & iCal

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** calendar and iCal are dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | — |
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
