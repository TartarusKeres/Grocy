# oracle/ – legacy Grocy as the behavioural oracle

The legacy PHP app has no test suite. For the migration to Next.js + MongoDB (see
[`migration-plan/`](../migration-plan/README.md)) it serves as the **oracle** instead: every question about
legacy behaviour is answered by running the real PHP app, deterministically, and comparing.

Everything in this directory is migration tooling. It never modifies the legacy application and is
**removed at cutover** (P8-06), together with the PHP code.

## Layout

| Path | What | Owner WP |
|---|---|---|
| `README.md` | this file | P0-01 |
| [`legacy-runner/`](legacy-runner/README.md) | run legacy Grocy (PHP 8.5, `php -S`) with a fake clock against a disposable data dir; Docker image + local fallback | P0-01 |
| `fixtures/<name>/` | fixture datasets: `grocy.db`, `storage/`, `dump/*.json` (tables), `views/*.json` (views) | P0-02 |
| `fixtures-large/` | large datasets for performance tests | P8-03 |
| `harness/` | contract test harness: record scenarios against PHP, verify against Next.js (own `package.json`) | P0-03 |
| `scenarios/<domain>/`, `golden/<domain>/` | API scenarios and their recorded golden responses | the Phase 3 WP of that domain |
| `ui-capture/` | screenshots and behaviour notes per legacy UI route | P0-04 |

## Quick start

```bash
# fresh install, migrations, known API key, fake clock at 2026-01-15 12:00:00 UTC, port 8111
oracle/legacy-runner/reset.sh _fresh
oracle/legacy-runner/api.sh GET /system/time
oracle/legacy-runner/stop.sh
```

Requirements: Docker (preferred), or PHP 8.5 + Composer + Yarn 1 + libfaketime locally.
Details, settings and pitfalls: [`legacy-runner/README.md`](legacy-runner/README.md).

## How other WPs use it

- **Fixtures (P0-02):** start from `reset.sh _fresh`; for the `demo` fixture start with `GROCY_MODE=dev`.
  The fixture's `grocy.db` is copied out of the runner's data dir.
- **Contract harness (P0-03) and Phase 3 WPs:** `eval "$(oracle/legacy-runner/reset.sh <fixture> <port>)"`
  before each scenario, then send requests to `$ORACLE_BASE_URL` with the header
  `GROCY-API-KEY: $ORACLE_API_KEY`. Use `ORACLE_NOW` for a scenario's `now`.
- **UI capture (P0-04):** the runner serves the legacy frontend packages (`public/packages`); log in as
  `admin` / `admin`.
- **Anyone with a question about legacy behaviour:** start the runner and try it, instead of guessing
  (PROTOCOL section 9).

## Conventions

- Default fake instant: `2026-01-15 12:00:00`, timezone `UTC` (`ORACLE_NOW`, `ORACLE_TZ`).
- Default API key: `oracle-legacy-runner-api-key` (`ORACLE_API_KEY`), user id 1 (`admin`).
- Default port: `8111` (`ORACLE_PORT`); several runners can run side by side on different ports.
