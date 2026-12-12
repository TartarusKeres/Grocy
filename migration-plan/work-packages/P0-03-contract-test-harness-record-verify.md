# P0-03 · Contract test harness (record & verify)

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | base |
| Depends on | [P0-01](P0-01-legacy-runner-php-app-deterministic-clock.md) |
| Unblocks | [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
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

- [x] Scenario format (YAML): `fixture`, `now`, `user`/`apiKey`, ordered `steps` of `{method, path, query, headers, body, expect?: {status}, capture?: {var: jsonpath}}` with variable substitution so IDs created in step N can be used in step N+1. Optional `afterState` list of `GET /api/objects/<entity>` calls to snapshot DB state.
- [x] Recorder: runs against the legacy runner (P0-01) after `reset.sh <fixture>`, writes `oracle/golden/<domain>/<scenario>.json` (status, selected headers, parsed JSON body or content hash for binary).
- [x] Verifier: runs the same scenario against a Next.js base URL after resetting MongoDB to the same fixture (via a hook command supplied by the web side, see P1-12) and diffs.
- [x] Normalisation rules (documented): semantic JSON equality, object key order ignored, numbers compared numerically (`1.0 == 1`, float tolerance 1e-9), volatile fields masked by rule (`row_created_timestamp` of rows created during the scenario, tokens, API keys, `error_details`), array order **is** significant unless the scenario marks `unordered: true`.
- [x] Binary responses (PNG, ICS, files): compare content type + decoded semantics where feasible (ICS: parsed events), otherwise status + content type only.
- [x] Example scenario + golden for `GET /api/system/info` and a create/read/delete round-trip on `/api/objects/locations`.

## Out of scope

- Domain scenarios (each Phase 3 WP owns `oracle/scenarios/<domain>/**`).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] `record` and `verify` commands documented in `oracle/harness/README.md`.
- [x] Example scenarios record against PHP and verify against PHP (self-check) with zero diffs.

## Notes & pitfalls

- Keep the harness independent of `web/` (own `package.json`) so it can run before the Next.js app exists.

## Handoff notes

**What exists** (details and all rules in [`oracle/harness/README.md`](../../oracle/harness/README.md)):

| Path | What |
|---|---|
| `oracle/harness/` | Standalone package (own `package.json`, `pnpm-lock.yaml`; deps: `yaml`, `zod`). Node runs the `.ts` sources directly (type stripping, Node >= 22.18), no build step. `pnpm check` = tsc + prettier + vitest (34 tests, incl. a full record/verify cycle against an in-process fake server). |
| `src/cli.ts` | `record <sel>…` (against `legacy-runner/reset.sh`), `verify <sel>… --against legacy\|command\|static`, `list <sel>…`. `<sel>` = file, directory or domain under `oracle/scenarios/`. Exit 1 on failures/diffs, 2 on usage errors. `--report <file>` writes JSON. |
| `src/index.ts` | Library API for P1-12: `findScenarios`, `loadScenario`, `recordScenarios`, `verifyScenarios`, `runScenario`, `compareRuns`, `formatDiff`, `legacyTarget`/`commandTarget`/`staticTarget` (or any object with `reset(req)` → `{baseUrl, apiKey}` and `dispose()`), and `compareJson`/`maskJson`/`MASK`… for snapshot parity. |
| `oracle/scenarios/_examples/` | `system-info.yaml` (info with masked runtime fields, 401 without credentials, key as query parameter, session login via `POST /login`, wrong key) and `locations-crud.yaml` (create → read → update → filtered list → ordered list → delete → 404 → unknown entity 400, `afterState: [locations]`). |
| `oracle/golden/_examples/` | Their golden files, recorded against legacy PHP 8.5 (Docker runner). |

**Reset hook contract (verify against Next.js):** the command gets `HARNESS_FIXTURE`, `HARNESS_NOW`, `HARNESS_ENV` (JSON of the scenario's `GROCY_*` overrides, also set as plain env vars), must reset the target and print `BASE_URL=…` and optionally `API_KEY=…` on stdout (`ORACLE_*` names accepted, so `reset.sh` is itself a valid hook).

**Verification (2026-12-11):** `record _examples` against legacy, `verify _examples --against legacy` → 0 diffs; a second `record` produced byte-identical golden files; `verify` through the command target (second runner on port 8112) → 0 diffs; the same with a different clock → the expected 4 diffs in `/api/system/time`. `pnpm -C oracle/harness check` and `pnpm -C web check` green.

**Deviations from the plan**

- The plan's `user`/`apiKey` scenario fields are one `auth` field (scenario default plus per-step override): `default` (runner key in the header), `none`, `{apiKey, in: header|query}`, `{user, password}` (logs in through `POST /login`, keeps the cookies).
- Extra scenario fields beyond the plan: `env` (`GROCY_*` overrides per scenario), `mask`, per-step `unordered`, `compareHeaders`, `binary`, `rawBody`, `bodyFile`. `now` defaults to the runner default `2026-01-15 12:00:00`.
- `row_created_timestamp` is masked when `>= now`. In `_fresh` (and any fixture built at the scenario instant) the rows the migrations or the fixture builder created also carry `now`, so they are masked too. Scenarios that must check fixture timestamps need a `now` later than the fixture instant.
- Headers are compared only where the golden file has them (ADR-003: "`Cache-Control` where legacy sets it"); extra headers of the new app are ignored. `charset=utf-8` is treated as the default.
- Images are compared by pixel size, not bytes (`binary: hash` to force bytes); calendars by parsed properties without `PRODID`/`DTSTAMP`/`UID`/`CREATED`/`LAST-MODIFIED`, in any event order.
- Examples use the `_fresh` fixture because P0-02's fixtures did not exist yet. No legacy file was changed and there is no behaviour difference from legacy, so there is no ADR-003 note to HUMAN.

**Known gaps / tips for dependants**

- The legacy runner and harness run scenarios serially per port (`php -S` is single-threaded). Use `--port` for parallel runs.
- Legacy quirks seen while recording (they are the contract): `created_object_id` is a **string**; a 401 has an empty `text/html` body; an unknown `/api/...` path returns **200** with an empty `text/html` body; `OPTIONS` without credentials returns 401; every response carries `Set-Cookie: grocy_session_*=deleted` (the harness does not record `Set-Cookie`).
- Building the runner image in the cloud sandbox: Docker Hub returned 429. Pulling `mirror.gcr.io/library/php:8.5-cli-trixie`, `mirror.gcr.io/library/composer:2` and `mirror.gcr.io/docker/dockerfile:1` and tagging them with the Docker Hub names first made `build.sh` work.
- CI does not run the harness tests yet (`.github/workflows/web-ci.yml` belongs to the done P1-01): note to HUMAN.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-11 · agent-140c · Claimed; built the harness (scenario schema, legacy/command/static targets, masking + semantic diff, ICS/image decoding, CLI, library API, docs, 34 tests), example scenarios recorded against legacy and self-verified with zero diffs; notes to P1-12, P0-02, ALL, HUMAN; merged. Next: none (done).
