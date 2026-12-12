# P7-02 · config.php conversion & settings compatibility

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** fresh installs only; no config.php conversion. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [7 – Data migration & operations](../phases/phase-7-data-migration-ops.md) |
| Size | S |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-03](P1-03-configuration-feature-flags-clock-logging.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Carry existing configuration over.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/scripts/convert-config.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P7-02
- `config-dist.php`
- `helpers/extensions.php (Setting)`

## Tasks

- [ ] Parse `data/config.php` `Setting(...)`/`DefaultUserSetting(...)` calls (no PHP execution; literal values, arrays) into `data/config.json`; warn on non-literal expressions.
- [ ] Map legacy `AUTH_CLASS` PHP class names to provider ids.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Round-trip tests with `config-dist.php` and sample configs.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
