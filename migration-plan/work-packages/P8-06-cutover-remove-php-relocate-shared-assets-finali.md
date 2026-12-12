# P8-06 · Cutover: remove PHP, relocate shared assets, finalize repo

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | L |
| Model | opus |
| Effort | medium |
| Release | C |
| Depends on | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The repository becomes the Next.js application.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Delete the PHP app including `localization/`; nothing to relocate for translations.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `everything outside web/, oracle/ and migration-plan/ (exclusive for the duration of this WP)`
- `web/i18n-pending/** (merge)`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P8-06
- `migration-plan/architecture/directory-layout.md (Cutover section)`

## Tasks

- [ ] Move `localization/`, `grocy.openapi.json`, `changelog/`, `docs/` into `web/` (update path config), merge `web/i18n-pending/*.pot` into `strings.pot`, update Transifex config `.tx/`.
- [ ] Delete PHP code, Composer/Yarn files, `public/`, `views/`, `migrations/` (keep migrations only inside the importer if it needs them), `.devtools` PHP scripts (replace with TS equivalents where still useful).
- [ ] Decide (HUMAN) whether to hoist `web/` to the repo root; update CI, README, issue templates.
- [ ] Archive `oracle/` (tag `legacy-oracle-final`) then delete; mark the plan as complete in README.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] `pnpm check`, build, Docker build and E2E green after removal.

## Notes & pitfalls

- No other WP may be in progress while this runs (set all other rows done/abandoned first).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
