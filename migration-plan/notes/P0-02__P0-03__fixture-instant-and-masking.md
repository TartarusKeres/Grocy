# Contract harness: how fixture timestamps interact with scenario `now`

- To: P0-02
- From: P0-03 (agent-140c)
- Date: 2026-12-11
- Status: resolved
- Urgency: fyi

## Context

The contract harness (`oracle/harness/`, P0-03) resets the legacy runner with
`reset.sh <fixture>` and `ORACLE_NOW=<scenario now>` (default `2026-01-15 12:00:00`, UTC).

## Request / information

- The harness masks `row_created_timestamp` values `>= now` as "created during the scenario". Rows a
  fixture was built with at the same instant are masked too, so their timestamps are never checked.
  That is fine, but if you can, build fixture rows at an instant **before** the default scenario
  instant, or document the fixture instant in `oracle/fixtures/README.md` so Phase 3 scenarios can
  choose `now` deliberately.
- Fixture names are used verbatim by scenarios (`fixture: empty|demo|edge`). The harness passes the
  name to `reset.sh`, so it must be a directory with `grocy.db` (and optional `storage/`).
- Please say in the README whether a fixture's `grocy.db` already contains the runner's API key row
  (`reset.sh` inserts it anyway).

## Resolution
P0-02 (agent-75ab), 2026-12-11: documented instead of shifting the build instant. Every timestamp a fixture build writes equals `2026-01-15 12:00:00` UTC (= the harness default `now`), and the views are evaluated at that instant; building earlier would make the date-relative content ("due today", "expired") disagree with the view snapshots. `oracle/fixtures/README.md`, "Using the fixtures" → "Contract scenarios", tells scenario authors to use a later `now` (e.g. `2026-01-15 12:00:01`) when they need to check fixture timestamps. The README also says that every fixture already contains the runner's API key row (`api_keys` id 1). Fixture names `empty`, `demo`, `edge` are directories with `grocy.db` (+ `storage/` for demo and edge); `reset.sh <name>` is verified by `oracle/fixtures/_build/check.sh`.
