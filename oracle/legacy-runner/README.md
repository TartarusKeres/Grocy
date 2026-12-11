# Legacy runner

Runs the legacy PHP Grocy of this repository headless, with a **fake clock** and a **disposable data
directory**, so it can act as the behavioural oracle (P0-01). Overview of `oracle/`: [../README.md](../README.md).

## One command

```bash
oracle/legacy-runner/reset.sh _fresh          # build (first time), fresh install, migrations, API key
oracle/legacy-runner/api.sh GET /system/time  # -> time_local "2026-01-15 12:00:00"
oracle/legacy-runner/stop.sh
```

`reset.sh` and `start.sh` print `KEY=VALUE` lines on stdout, so scripts can do:

```bash
eval "$(oracle/legacy-runner/reset.sh demo 8112)"
curl -H "GROCY-API-KEY: $ORACLE_API_KEY" "$ORACLE_BASE_URL/api/stock"
```

## Scripts

| Script | Purpose |
|---|---|
| `build.sh [--force]` | Docker: build the image `grocy-oracle-legacy:latest` from the repository root. Local: stage the app in `.cache/app` and run `composer install` / `yarn install` there. `start.sh` calls it when needed. |
| `start.sh <data-dir> [port]` | Start the app on `127.0.0.1:<port>` against `<data-dir>` (created if missing; a minimal `config.php` is written if there is none). Runs the migrations (`GET /` twice), inserts the known API key, checks `GET /api/system/info` = 200, then returns. |
| `stop.sh [port \| --all]` | Stop the runner on a port (default `$ORACLE_PORT`) or all runners. The data dir is kept. |
| `reset.sh <fixture> [port] [--no-start]` | Stop the runner on the port, recreate its data dir `.state/data/port-<port>` from a fixture and start it. `<fixture>` is a name under `oracle/fixtures/` (copies `grocy.db` and `storage/`), a path to such a directory or to a `grocy.db`, or `_fresh` (empty data dir = fresh install). |
| `api.sh <method> <path> [json \| @file]` | Call the API with the known key. `<path>` with or without `/api`, query strings allowed (no URL globbing). Body to stdout, `HTTP <status>` to stderr, exit 1 on 4xx/5xx. Meant for JSON; use `curl` for binary responses. |
| `selftest.sh [port]` | Acceptance self-test: fresh install, API key, frozen instant (PHP and SQLite), static assets, reproducibility across two resets. |
| `serve.sh` | Internal: `php -S` under libfaketime (container entrypoint and local mode). |
| `router.php` | Internal: router for `php -S` (static files from `public/`, everything else to `public/index.php`). |
| `bootstrap.php` | Internal: inserts the known API key into a migrated `grocy.db`. |

## Settings (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `ORACLE_PORT` | `8111` | Host port (bound to 127.0.0.1). The optional `[port]` argument wins. |
| `ORACLE_NOW` | `2026-01-15 12:00:00` | Fake instant the clock starts at, `YYYY-MM-DD HH:MM:SS`, in `ORACLE_TZ`. |
| `ORACLE_TZ` | `UTC` | Timezone of PHP (`date.timezone`) and of SQLite `localtime` (`TZ`). |
| `ORACLE_CLOCK` | `step` | `step` or `realtime`, see "Clock" below. |
| `ORACLE_CLOCK_STEP` | `0.000001` | Step mode: seconds the clock advances per time call. |
| `ORACLE_API_KEY` | `oracle-legacy-runner-api-key` | API key inserted for user id 1 (`admin`), never expires. |
| `ORACLE_RUNNER` | `auto` | `docker`, `local`, or `auto` (Docker if the daemon is reachable, else local PHP >= 8.5). |
| `ORACLE_IMAGE` | `grocy-oracle-legacy:latest` | Docker image tag. |
| `ORACLE_STATE_DIR` | `oracle/legacy-runner/.state` | State files, logs, `reset.sh` data dirs (git-ignored). |
| `ORACLE_LOCAL_APP_DIR` | `oracle/legacy-runner/.cache/app` | Local mode: staged legacy app (git-ignored). |
| `ORACLE_FAKETIME_LIB` | auto-detected | Local mode: path to `libfaketime.so.1` (`.dylib` on macOS). |
| `ORACLE_EXTRA_CA_CERT` | `$SSL_CERT_FILE` | Docker build only: extra CA bundle for a TLS-inspecting proxy. |
| `ORACLE_START_TIMEOUT` | `120` | Seconds to wait for the server and for the migrations. |
| `GROCY_*` | — | Passed to the app as setting overrides (legacy `config-dist.php` mechanism), e.g. `GROCY_MODE=dev` (demo data, no auth), `GROCY_DEFAULT_LOCALE=de`. `GROCY_DATAPATH` is set by the runner. |

The app runs in mode `production` with authentication enabled (`DefaultAuthMiddleware`: session cookie
or `GROCY-API-KEY` header). The default user is `admin` / `admin` (created by migration 0027).

## Clock

The PHP process runs under [libfaketime](https://github.com/wolfcw/libfaketime), which fakes
`time()`, `gettimeofday()` and `clock_gettime()` for PHP **and** for SQLite (`datetime('now')`).

- **`step` (default):** `FAKETIME="@<ORACLE_NOW> i<ORACLE_CLOCK_STEP>"`. The clock starts at `ORACLE_NOW`
  and advances by 1 µs **per time call**, independent of wall-clock time. Second-resolution values
  (`date()`, `datetime('now')`, `row_created_timestamp`, `GET /api/system/time`) therefore show
  exactly `ORACLE_NOW` for anything short of about a million time calls, and the sequence of time
  values, including `uniqid()` based ids (`transaction_id`, `stock_id`), is reproducible for the
  same sequence of requests after a `reset.sh`.
- **`realtime`:** `FAKETIME="@<ORACLE_NOW>"`. Starts at `ORACLE_NOW` and runs at real speed. Timestamps
  then depend on timing; use it only if step mode gets in the way.
- A completely frozen clock (`FAKETIME="<ORACLE_NOW>"` without `@`) is **not** offered: PHP's
  `uniqid()` busy-waits until the microsecond changes, so the second `uniqid()` call in a request
  (e.g. in `StockService::AddProduct`) would hang forever, and identical ids would break bookings.

The clock state lives in the server process. `php -S` runs a single worker, so requests are handled
one after another. Every `start.sh` begins at `ORACLE_NOW` again; `reset.sh` is the way to get a
reproducible run. `sleep()` does not advance the fake clock in step mode.

## Docker mode (preferred)

Needs Docker with BuildKit (Docker 23+). The image (`Dockerfile`, build context = repository root,
`Dockerfile.dockerignore`) contains:

- `php:8.5-cli-trixie` plus `gd` (jpeg, freetype, webp) and `intl`; `fileinfo pdo_sqlite ctype zlib mbstring` are built in. The build fails if one is missing.
- libfaketime, sqlite3 (for debugging: `docker exec -it grocy-oracle-8111 sqlite3 /data/grocy.db`).
- the legacy app in `/grocy` with `composer install --no-dev` (`packages/`) and `yarn install` (`public/packages/`, Yarn 1.22 from npm: Debian's `yarnpkg` is Yarn 4, which ignores the legacy `.yarnrc`).

At run time the data dir is mounted at `/data` and this directory at `/oracle` (read-only), so script
changes need no rebuild. Rebuild with `build.sh` after legacy code changes (the image is a snapshot).
The container runs as your uid/gid, so files in the data dir belong to you. Logs: `docker logs grocy-oracle-<port>`.

Behind a proxy, `build.sh` forwards `HTTPS_PROXY`/`HTTP_PROXY`/`NO_PROXY` as build args, uses
`--network host` when the proxy is on localhost, switches apt to `https://deb.debian.org` when only an
HTTPS proxy is set, and trusts `ORACLE_EXTRA_CA_CERT` (default `SSL_CERT_FILE`) during the build only.

## Local mode (no Docker)

Requirements:

- **PHP 8.5** CLI with `fileinfo pdo_sqlite gd ctype intl zlib mbstring`. PHP 8.3/8.4 will not work (the legacy code needs 8.5); do not downgrade the legacy code.
- Composer 2, Yarn 1 (classic), rsync.
- libfaketime: Debian/Ubuntu `apt install libfaketime`, Fedora `dnf install libfaketime`, macOS `brew install libfaketime`. Set `ORACLE_FAKETIME_LIB` if it is not found.

```bash
ORACLE_RUNNER=local oracle/legacy-runner/reset.sh _fresh
```

`build.sh` copies the legacy app (without `.git`, `migration-plan/`, `oracle/`, `web/`, `data/`) to
`.cache/app` and installs the dependencies there, so the working tree stays untouched. It re-installs
only when `composer.lock` / `yarn.lock` change; rerun `build.sh` after legacy code changes.
The server log is `.state/runner-<port>.log`.

macOS: libfaketime is injected with `DYLD_INSERT_LIBRARIES`, which does not work for binaries under
System Integrity Protection. Homebrew's PHP is fine; check with `api.sh GET /system/time`.

## Pitfalls

- The first `GET /` after a new data dir only resets the view cache and redirects; the second one runs
  the migrations. `start.sh` does both.
- The known API key is a row in `api_keys` (`description` = `oracle legacy runner`). On a fresh install
  it gets id 1. It is inserted into whatever database the runner uses, including fixture copies.
- Data dirs from `reset.sh` live in `.state/data/port-<port>` and are wiped by the next `reset.sh` on
  that port. Pass your own directory to `start.sh` to keep one.
- PHP settings differ from the CLI defaults on purpose, to match a normal web-server install
  (`php.ini-production`): `output_buffering=4096` (legacy `app.php` calls `ob_clean()`) and
  `display_errors=stderr` (notices/warnings go to the server log, never into responses).
- `php -S` is single-threaded: a slow request blocks the next one. That is intended (determinism).
- `GROCY_MODE=dev|demo|prerelease` disables authentication (user id 1) and generates demo data on `GET /`.
