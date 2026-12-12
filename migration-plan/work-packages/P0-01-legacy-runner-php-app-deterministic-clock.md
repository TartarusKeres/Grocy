# P0-01 · Legacy runner (PHP app, deterministic clock)

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | base |
| Depends on | — |
| Unblocks | [P0-02](P0-02-fixture-datasets-snapshots.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P0-04](P0-04-legacy-ui-capture-screenshots-behaviour-notes.md), [P0-04a](P0-04a-legacy-ui-capture-base-pages.md) |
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

- [x] Provide `oracle/legacy-runner/` with a Docker setup (preferred: `php:8.5-cli` + required extensions `fileinfo pdo_sqlite gd ctype intl zlib mbstring`, Composer, Yarn) **and** a documented non-Docker fallback (local PHP >= 8.5). The repo requires PHP 8.5 (`PDO\Sqlite` class); PHP 8.3 will not work.
- [x] Start the app with `php -S` (router = `public/index.php`) against a data dir given by `GROCY_DATAPATH`, mode `production`, auth enabled, a known API key and the default `admin/admin` user.
- [x] Freeze time for the PHP process with libfaketime (`FAKETIME="@2026-01-15 12:00:00"`, `TZ=UTC`) so date-relative logic (due soon, overdue, chores schedule) is reproducible. Make the frozen instant configurable (`ORACLE_NOW`).
- [x] Scripts: `start.sh <data-dir> [port]`, `stop.sh`, `reset.sh <fixture-name>` (copies a fixture DB into a temp data dir), `api.sh <method> <path> [json]` convenience wrapper.
- [x] Trigger initial migrations (GET `/` once) and verify `GET /api/system/info` returns 200 with the API key header `GROCY-API-KEY`.
- [x] Write `oracle/README.md`: purpose of `oracle/`, layout, how other WPs use it, removal at cutover (P8-06).

## Out of scope

- Fixture content (P0-02)
- Scenario recording (P0-03)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Fresh clone -> one command starts legacy Grocy on a port with frozen time.
- [x] `date`-dependent endpoint (`GET /api/system/time`) returns the frozen instant.
- [x] Works without Docker when PHP 8.5 is installed locally (documented).

## Notes & pitfalls

- If Docker is unavailable in your environment and PHP 8.5 cannot be installed, record that in your WP log and write a note to HUMAN; do not downgrade the legacy code.
- Do not modify any legacy PHP file; configuration happens via env vars / data dir only.

## Handoff notes

**What exists** (all in `oracle/legacy-runner/`, overview in `oracle/README.md`, details in `oracle/legacy-runner/README.md`):

| File | Public interface |
|---|---|
| `reset.sh <fixture> [port] [--no-start]` | Main entry point. Stops the runner on the port, recreates `.state/data/port-<port>` from `oracle/fixtures/<fixture>/` (`grocy.db` + `storage/`), a path, or `_fresh` (empty = fresh install), then `start.sh`. |
| `start.sh <data-dir> [port]` | Starts PHP 8.5 `php -S` under libfaketime, runs migrations (`GET /` twice), inserts the API key, checks `GET /api/system/info` = 200. stdout: `ORACLE_BASE_URL`, `ORACLE_API_KEY`, `ORACLE_PORT`, `ORACLE_DATA_DIR`, `ORACLE_NOW`, `ORACLE_RUNNER` as `KEY=VALUE` (use `eval "$(…)"`). |
| `stop.sh [port \| --all]`, `api.sh <method> <path> [json\|@file]`, `build.sh [--force]` | Stop; call the API with the key (body stdout, `HTTP <code>` stderr, exit 1 on >= 400); build image / stage local app. |
| `selftest.sh [port]` | Acceptance test (fresh install, key, fake instant in PHP and SQLite, static assets, reproducibility). |
| `Dockerfile` (+ `Dockerfile.dockerignore`) | Image `grocy-oracle-legacy:latest`: `php:8.5-cli-trixie` + gd/intl, libfaketime, legacy app with composer + Yarn 1 packages. Context = repo root. |

Defaults: port `8111`, `ORACLE_NOW=2026-01-15 12:00:00`, `ORACLE_TZ=UTC`, API key `oracle-legacy-runner-api-key` (user 1 `admin`, password `admin`), mode `production`, auth on. `GROCY_*` env vars are passed through as legacy setting overrides (e.g. `GROCY_MODE=dev` for demo data).

**Deviations from the plan**

- Clock: `FAKETIME="@<ORACLE_NOW> i0.000001"` (default `ORACLE_CLOCK=step`) instead of plain `"@<ORACLE_NOW>"`. Plain `@` lets the clock run at wall-clock speed (not reproducible). A truly frozen clock (`FAKETIME="<ORACLE_NOW>"`) hangs: PHP's `uniqid()` busy-waits for the microsecond to change, and legacy calls it several times per booking. Step mode advances 1 µs per time call, independent of wall time: second-resolution values equal `ORACLE_NOW`, and `uniqid()` ids (`transaction_id`, `stock_id`) are identical across runs after `reset.sh` (verified with a purchase + consume run twice). `ORACLE_CLOCK=realtime` gives the plain `@` behaviour.
- `php -S` runs with `output_buffering=4096` and `display_errors=stderr` (as `php.ini-production`) rather than CLI defaults; otherwise PHP notices leak into response bodies (seen in `GROCY_MODE=dev`).
- The Docker build installs Yarn 1.22 from npm with `--ignore-engines` (Debian's `yarnpkg` is Yarn 4 and ignores `.yarnrc`; `@zxing/library` declares node >= 24 but only its browser files are used). Composer falls back to `--prefer-source` (git) when GitHub dist downloads fail.
- No legacy file was changed; there is no behaviour difference from legacy, so no ADR-003 note to HUMAN.

**Verification** (2026-12-11): `selftest.sh` green in Docker mode, and in local mode (run inside a PHP 8.5 container with the repo mounted read-only). Deterministic `uniqid` check and `GROCY_MODE=dev` demo data checked by hand. DoD item 2 (`pnpm -C web check`) does not apply: `web/` does not exist yet and this WP has no code under it. `shellcheck` is clean.

**Known gaps / tips for dependants**

- The API key row is inserted into every database the runner starts on, including fixture copies. On a fresh install it is `api_keys.id = 1`. P0-02 should decide whether fixtures are taken before or after this insert (see note `P0-02__P0-01__runner-facts-for-fixtures.md`).
- Every `start.sh` restarts the clock at `ORACLE_NOW`; timestamps of rows created during a scenario equal `ORACLE_NOW` at second resolution. Scenario `now` → set `ORACLE_NOW` before `reset.sh`.
- `php -S` is single-threaded and the clock is per process: run scenarios serially per port; use several ports for parallelism.
- Building behind a TLS-inspecting proxy: `build.sh` forwards proxy variables and trusts `ORACLE_EXTRA_CA_CERT` (default `$SSL_CERT_FILE`) during the build only. In Claude cloud sessions the Docker daemon is not running at start: run `dockerd` in the background first. Docker Hub may rate-limit pulls (429); retry.
- The image is a snapshot of the legacy code: rerun `build.sh` if legacy files change (they should not before P8-06).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-11 · agent-3c9e · Claimed, built runner (Docker + local fallback), step clock, scripts, docs; selftest green in both modes; merged. Next: none (done).
