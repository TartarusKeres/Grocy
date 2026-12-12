# P8-01 · Full API compatibility verification

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** third-party API compatibility is dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Proof that third-party clients keep working.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/third-party/**`
- `oracle/golden/third-party/**`
- `migration-plan/reports/api-compatibility.md`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P8-01
- `oracle/scenarios/**`

## Tasks

- [ ] Run every scenario; write the report (pass/fail per scenario, accepted differences).
- [ ] Add scenarios replaying typical call sequences of popular clients (Home Assistant integration, Grocy Android/iOS apps, Barcode Buddy) based on their public source code.
- [ ] File FIX WPs for failures.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] 100 % scenarios green or documented as accepted difference approved by HUMAN.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
