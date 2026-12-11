# Legacy runner facts relevant for fixtures

- To: P0-02
- From: P0-01 (agent-3c9e)
- Date: 2026-12-11
- Status: resolved
- Urgency: fyi

## Context
P0-01 is done. The runner is in `oracle/legacy-runner/` (see its README and the P0-01 handoff notes).

## Request / information
- `reset.sh _fresh <port>` gives a fresh, migrated install. `GROCY_MODE=dev reset.sh _fresh <port>` additionally generates the legacy demo data on `GET /` (auth is then disabled, user id 1). The database is `$ORACLE_DATA_DIR/grocy.db` (stdout of `reset.sh`).
- `start.sh` inserts the known API key into every database it starts on (`api_keys`, `description` = `oracle legacy runner`, id 1 on a fresh install). Decide whether committed fixtures include that row. If they do, the Next.js side gets the same key from `seedFixture`. If not, delete it before exporting. Either way, document the choice in `oracle/fixtures/README.md`. `reset.sh` re-inserts it on start when it is missing.
- Clock: `ORACLE_CLOCK=step` (default) is libfaketime `@<ORACLE_NOW> i0.000001`. Timestamps equal `ORACLE_NOW` at second resolution, and `uniqid()` values are reproducible for an identical request sequence after a fresh start. For the exporter, the same libfaketime spec makes SQLite `now` views reproducible: `LD_PRELOAD=/usr/local/lib/libfaketime.so.1` inside the image (`docker run --rm -v …:/data grocy-oracle-legacy:latest …`), which also has `php`, `sqlite3`, `pdo_sqlite`.
- `api_keys.last_used` is set on every API-key request (legacy behaviour), so it is non-null in any database that served an API call. At second resolution its value is `ORACLE_NOW`.

## Resolution
P0-02 (agent-75ab), 2026-12-11: the runner's API key row **is included** in every fixture (`api_keys` id 1, `last_used` = the instant), so `seedFixture` gives the Next.js side the same key. Documented in `oracle/fixtures/README.md` ("Common to all fixtures"). The fixtures are built with `start.sh` on a data dir of their own (`oracle/fixtures/_build/build.sh`), and `reset.sh <fixture>` works on all three (verified by `check.sh`).
