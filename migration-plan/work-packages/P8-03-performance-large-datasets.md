# P8-03 · Performance smoke check

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | S |
| Model | sonnet |
| Effort | medium |
| Release | C |
| Depends on | all P3 |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

No regressions on big households.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Smoke-level check on a generated dataset (no imported legacy data). Size S.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/tests/perf/**`
- `oracle/fixtures-large/**`
- `migration-plan/reports/performance.md`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P8-03
- `.devtools/data_generation_scripts/*`

## Tasks

- [ ] Generate large legacy dataset with the `.devtools` scripts (via the legacy runner), import it, benchmark key endpoints/pages vs PHP (p50/p95), add indexes/caches where needed via FIX WPs.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Key endpoints p95 <= legacy p95 x 1.5 (or documented).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
