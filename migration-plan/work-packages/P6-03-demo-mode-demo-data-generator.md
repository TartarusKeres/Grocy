# P6-03 · Demo mode & demo data generator

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** demo mode is dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [6 – Cross-cutting features](../phases/phase-6-cross-cutting.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

`dev`/`demo`/`prerelease` modes behave like legacy.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/demo-data/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P6-03
- `services/DemoDataGeneratorService.php`
- `localization/demo_data.pot`
- `app.php (modes)`

## Tasks

- [ ] Port demo data generation (localized via `demo_data` domain, dates relative to `clock.now()`), `?nodemodata` skip, per-locale database for demo/prerelease, run once after bootstrap.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Demo data generated at the oracle instant equals `oracle/fixtures/demo/dump` (ignoring hashes/timestamps).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
