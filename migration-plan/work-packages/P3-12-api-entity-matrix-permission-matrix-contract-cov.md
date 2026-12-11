# P3-12 · API: entity matrix & permission matrix contract coverage

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | M (about one session) |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), all P2 |
| Unblocks | [P8-01](P8-01-full-api-compatibility-verification.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md) |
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
