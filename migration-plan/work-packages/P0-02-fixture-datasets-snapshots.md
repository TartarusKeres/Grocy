# P0-02 · Fixture datasets & snapshots

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | L |
| Model | — |
| Effort | — |
| Release | base |
| Depends on | [P0-01](P0-01-legacy-runner-php-app-deterministic-clock.md) |
| Unblocks | [P0-04](P0-04-legacy-ui-capture-screenshots-behaviour-notes.md), [P0-04a](P0-04a-legacy-ui-capture-base-pages.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Deterministic legacy datasets plus machine-readable snapshots (every table and every view) that Phase 1/2 tests use as ground truth without running PHP.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/fixtures/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P0-02
- `services/DemoDataGeneratorService.php`
- `.devtools/data_generation_scripts/*`
- `migration-plan/reference/db-views.md`
- `migration-plan/reference/legacy-schema.sql`

## Tasks

- [x] Create fixtures under `oracle/fixtures/<name>/`: `empty` (fresh install after all migrations, default seed rows only), `demo` (legacy demo data generated in `dev` mode at the frozen instant, locale `en`), `edge` (hand-crafted via the legacy API: nested recipes 3 levels deep, parent/child products with cumulated min stock, product-specific and default QU conversions incl. chains, all userfield types on several entities, multiple shopping lists, chores of every period type and assignment type, batteries/tasks due/overdue, opened/frozen/spoiled stock, price history, undone bookings).
- [x] For each fixture commit: `grocy.db` (SQLite file), `storage/` (uploaded files, if any), `dump/<table>.json` (all rows, column order preserved, values as PDO would return them: integers/floats native, **empty strings converted to null** like `PDO::NULL_EMPTY_STRING`), `views/<view>.json` (output of `SELECT * FROM <view>` for all 45 views evaluated at the frozen instant for user id 1).
- [x] Write the exporter as a script in `oracle/fixtures/_build/` (Python or Node) that registers the same SQLite functions as `services/DatabaseService.php` (`regexp`, `grocy_user_setting` reading user 1 settings with defaults from `config-dist.php`, `ceil`) and runs under the frozen clock (libfaketime) so `now`-dependent views are reproducible.
- [x] Write `oracle/fixtures/README.md` describing each fixture, the frozen instant, the timezone and how to regenerate.

## Out of scope

- Golden API responses (P3 WPs record those via P0-03).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] All 3 fixtures with `grocy.db`, `dump/*.json` for all 36 tables and `views/*.json` for all 45 views.
- [x] Regeneration is a single documented command and is deterministic (byte-identical output on re-run).

## Notes & pitfalls

- Keep fixtures small enough for fast tests (demo fixture is the largest; target < 5 MB total).
- Large-dataset performance fixtures are P8-03, not here.

## Handoff notes

**What exists** (details: `oracle/fixtures/README.md`)

| Path | Content |
|---|---|
| `oracle/fixtures/{empty,demo,edge}/` | `grocy.db`, `storage/` (demo, edge), `dump/<table>.json` (37 tables), `views/<view>.json` (45 views), `manifest.json` (instant, timezone, user id, API key, PHP/SQLite versions, row counts) |
| `oracle/fixtures/_build/build.sh [fixture…]` | **Single regeneration command** (all three by default). Runs legacy Grocy through `oracle/legacy-runner/start.sh` on port 8131, creates the data, post-processes, exports |
| `oracle/fixtures/_build/check.sh [--no-rebuild] [fixture…]` | Rebuild + byte-identical comparison + cross-check of the snapshots against `GET /api/objects/{entity}` of the runner started on each fixture |
| `_build/export.php` | The exporter (PHP 8.5 in the runner image, under libfaketime): same PDO setup and SQL functions as `DatabaseService` (`regexp`, `grocy_user_setting` for user 1 with `config-dist.php` defaults via the legacy helpers, `ceil`) |
| `_build/edge.php` | Builds `edge` through the legacy REST API (coverage list in the README) |
| `_build/postprocess.php`, `config.php.tpl`, `demo-resources/`, `fetch-demo-resources.sh`, `crosscheck.php`, `lib.sh` | Determinism helpers and the cross-check |

**Snapshot format:** `{"name", "type", "columns", "empty_strings", "rows"}`, one row object per line, keys in column order. Values exactly as PDO returns them to the legacy app (int, float with `.0` kept, string, null; `''` → `null`). `empty_strings` = `{column: [row indexes]}` of cells stored as `''`, so the snapshot is lossless. Tables ordered by rowid; views in SQLite's natural order (not a contract).

**Verification (2026-12-11):** `check.sh` green: rebuild byte-identical (269 files), and all 34 listable entities (tables and views) equal the legacy API response for `empty`, `demo` and `edge` (0 mismatches). PHP scripts lint clean on PHP 8.5, shell scripts shellcheck clean. DoD item 2 (`pnpm -C web check`) does not apply: no file under `web/` changed. Total committed size about 4.6 MB (target < 5 MB).

**Deviations from the plan**

- The exporter is **PHP**, not Python/Node: it runs in the runner image with the real `PDO\Sqlite`, so value types, `NULL_EMPTY_STRING` and the type coercion of SQL callback results (e.g. a `false` default user setting) are those of legacy by construction. `crosscheck.php` proves it against the API.
- **37 tables** are dumped, not 36: the 36 data tables plus `migrations` (a real table of every legacy DB, holding its migration level; consumers may skip it). `sqlite_sequence` is not dumped (it is in `grocy.db`).
- Snapshot files carry an extra `empty_strings` key (see "Legacy quirks" below); without it, `NULL_EMPTY_STRING` would lose a distinction the views make.
- `demo` pictures are **scaled-down copies** of the upstream demo resources (committed in `_build/demo-resources/`, same file names), to stay under 5 MB and to avoid network access during the build.
- Password hashes are replaced by fixed hashes of the same passwords after the build (`postprocess.php`); legacy salts them randomly.
- No legacy file changed; no behaviour difference from legacy, so no ADR-003 note.

**Decisions**

- The runner's API key row (`api_keys` id 1) **is included** in every fixture (resolves the P0-01 note).
- Views are evaluated for user id 1 at `2026-01-15 12:00:00` UTC; `edge` stores `stock_due_soon_days = 7` for user 1, `demo`/`empty` use the default 5.
- RNG: `mt_srand(20260115)` from the data dir's `config.php` on every request (demo prices and chore executors, `random` chore assignment).

**Legacy quirks found** (README "Legacy quirks"; notes to ALL and P1-12)

1. The API stores `''` for every JSON `null` (HTMLPurifier in `GetParsedAndFilteredRequestBody`); SQL views treat `''` ≠ NULL. Even the seed row `meal_plan_sections` -1 has `name = ''`. Matches ADR-002 (store `""`, `null` on output), but read models, hooks and seeding must keep the distinction.
2. Creating a product inserts factor-1 product conversions for its purchase/consume/price units when none resolves; inserting a conversion inserts the reverse one.
3. Purchases and stock edits compact stock, so `stock_splits` is normally empty (`edge` has one row via transfer away and back).
4. Consuming from an inactive location fails with `Location does not exist`.
5. `yearly` chores take month/day from `start_date`.

**Known gaps:** `sessions` is empty in every fixture. Large datasets are P8-03.

**Tips for dependants**

- P1-12 `seedFixture`: load `rows`, then restore `''` from `empty_strings` (otherwise `quantity_units_resolved`, `product_qu_relations` etc. differ in `edge`); skip or keep `migrations` as you see fit; copy `storage/`; fake clock = `manifest.json` `now`.
- Read models: compare as multisets and numbers numerically; check the `edge` fixture first, it has the most non-trivial rows.
- Runner: `reset.sh edge <port>` works on all three fixtures; do not change `ORACLE_TZ` for them. Contract scenarios: fixture row timestamps equal the harness default `now` and are therefore masked; use a later `now` to check them (README "Contract scenarios").
- To change a fixture: edit `_build/`, run `build.sh`, then `check.sh --no-rebuild`, and commit everything. Every rebuild of `edge` changes ids only if the steps change.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-11 · agent-75ab · Claimed (P0-03 was taken minutes earlier), built the fixture tooling and the `empty`, `demo` and `edge` fixtures; `check.sh` green (byte-identical rebuild, 0 API mismatches); notes to ALL and P1-12; P0-01 and P0-03 notes resolved; merged. Next: none (done).
