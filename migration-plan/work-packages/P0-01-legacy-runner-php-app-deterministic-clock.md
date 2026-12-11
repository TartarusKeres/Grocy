# P0-01 · Legacy runner (PHP app, deterministic clock)

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | M (about one session) |
| Depends on | — |
| Unblocks | [P0-02](P0-02-fixture-datasets-snapshots.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P0-04](P0-04-legacy-ui-capture-screenshots-behaviour-notes.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

A scripted, reproducible way to run the *current* PHP Grocy (this repository) headless with a frozen clock and a disposable data directory, so it can act as the behavioural oracle.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/README.md`
- `oracle/legacy-runner/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P0-01
- `public/index.php`
- `app.php`
- `config-dist.php`
- `composer.json`
- `package.json`
- `README.md (Platform Support)`

## Tasks

- [ ] Provide `oracle/legacy-runner/` with a Docker setup (preferred: `php:8.5-cli` + required extensions `fileinfo pdo_sqlite gd ctype intl zlib mbstring`, Composer, Yarn) **and** a documented non-Docker fallback (local PHP >= 8.5). The repo requires PHP 8.5 (`PDO\Sqlite` class); PHP 8.3 will not work.
- [ ] Start the app with `php -S` (router = `public/index.php`) against a data dir given by `GROCY_DATAPATH`, mode `production`, auth enabled, a known API key and the default `admin/admin` user.
- [ ] Freeze time for the PHP process with libfaketime (`FAKETIME="@2026-01-15 12:00:00"`, `TZ=UTC`) so date-relative logic (due soon, overdue, chores schedule) is reproducible. Make the frozen instant configurable (`ORACLE_NOW`).
- [ ] Scripts: `start.sh <data-dir> [port]`, `stop.sh`, `reset.sh <fixture-name>` (copies a fixture DB into a temp data dir), `api.sh <method> <path> [json]` convenience wrapper.
- [ ] Trigger initial migrations (GET `/` once) and verify `GET /api/system/info` returns 200 with the API key header `GROCY-API-KEY`.
- [ ] Write `oracle/README.md`: purpose of `oracle/`, layout, how other WPs use it, removal at cutover (P8-06).

## Out of scope

- Fixture content (P0-02)
- Scenario recording (P0-03)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Fresh clone -> one command starts legacy Grocy on a port with frozen time.
- [ ] `date`-dependent endpoint (`GET /api/system/time`) returns the frozen instant.
- [ ] Works without Docker when PHP 8.5 is installed locally (documented).

## Notes & pitfalls

- If Docker is unavailable in your environment and PHP 8.5 cannot be installed, record that in your WP log and write a note to HUMAN; do not downgrade the legacy code.
- Do not modify any legacy PHP file; configuration happens via env vars / data dir only.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
