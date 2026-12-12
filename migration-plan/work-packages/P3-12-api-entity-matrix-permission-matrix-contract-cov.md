# P3-12 · API: entity matrix & permission matrix contract coverage

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** third-party API compatibility is dropped; API WPs test their own endpoints. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | [P8-03](P8-03-performance-large-datasets.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Exhaustive coverage that only makes sense once all hooks exist.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/objects-matrix/**`
- `oracle/golden/objects-matrix/**`
- `oracle/scenarios/permissions-matrix/**`
- `oracle/golden/permissions-matrix/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-12
- `grocy.openapi.json (ExposedEntity enums)`

## Tasks

- [ ] For every exposed entity: list (+ each query operator once), get, add, edit, delete (where allowed), forbidden operations.
- [ ] For every API operation: request as a user lacking the required permission -> legacy status/body.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] All matrix scenarios green.

## Notes & pitfalls

- Failures found here are fixed via FIX WPs against the owning Phase 2/3 WP files.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
