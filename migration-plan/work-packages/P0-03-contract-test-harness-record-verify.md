# P0-03 · Contract test harness (record & verify)

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | M (about one session) |
| Depends on | [P0-01](P0-01-legacy-runner-php-app-deterministic-clock.md) |
| Unblocks | [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), all P3 |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

A standalone TypeScript tool that replays scenario files against a target base URL and either records golden responses (target = legacy PHP) or verifies them (target = Next.js).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/harness/**`
- `oracle/scenarios/_examples/**`
- `oracle/golden/_examples/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P0-03
- `grocy.openapi.json`
- `controllers/Api/BaseApiController.php`
- `controllers/ExceptionController.php`

## Tasks

- [ ] Scenario format (YAML): `fixture`, `now`, `user`/`apiKey`, ordered `steps` of `{method, path, query, headers, body, expect?: {status}, capture?: {var: jsonpath}}` with variable substitution so IDs created in step N can be used in step N+1. Optional `afterState` list of `GET /api/objects/<entity>` calls to snapshot DB state.
- [ ] Recorder: runs against the legacy runner (P0-01) after `reset.sh <fixture>`, writes `oracle/golden/<domain>/<scenario>.json` (status, selected headers, parsed JSON body or content hash for binary).
- [ ] Verifier: runs the same scenario against a Next.js base URL after resetting MongoDB to the same fixture (via a hook command supplied by the web side, see P1-12) and diffs.
- [ ] Normalisation rules (documented): semantic JSON equality, object key order ignored, numbers compared numerically (`1.0 == 1`, float tolerance 1e-9), volatile fields masked by rule (`row_created_timestamp` of rows created during the scenario, tokens, API keys, `error_details`), array order **is** significant unless the scenario marks `unordered: true`.
- [ ] Binary responses (PNG, ICS, files): compare content type + decoded semantics where feasible (ICS: parsed events), otherwise status + content type only.
- [ ] Example scenario + golden for `GET /api/system/info` and a create/read/delete round-trip on `/api/objects/locations`.

## Out of scope

- Domain scenarios (each Phase 3 WP owns `oracle/scenarios/<domain>/**`).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] `record` and `verify` commands documented in `oracle/harness/README.md`.
- [ ] Example scenarios record against PHP and verify against PHP (self-check) with zero diffs.

## Notes & pitfalls

- Keep the harness independent of `web/` (own `package.json`) so it can run before the Next.js app exists.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
