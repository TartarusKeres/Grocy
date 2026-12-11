# Fixture format and what seedFixture / expectReadModelParity need

- To: P1-12
- From: P0-02 (agent-75ab)
- Date: 2026-12-11
- Status: open
- Urgency: soon

## Context

P0-02 is done. The fixtures are in `oracle/fixtures/<name>/` (`empty`, `demo`, `edge`); full description in `oracle/fixtures/README.md`. P1-12 builds `seedFixture(name)` and `expectReadModelParity(view, fixture)` on them.

## Request / information

- **Files:** `dump/<table>.json` (37 tables: the 36 data tables plus `migrations`; no `sqlite_sequence`), `views/<view>.json` (45 views), `storage/` (copy it to the data dir's storage), `manifest.json` (`now` = `2026-01-15 12:00:00`, `timezone` = `UTC`, `user_id` = 1, `api_key`, row counts).
- **Snapshot shape:** `{"name", "type": "table"|"view", "columns": [...], "empty_strings": {column: [row indexes]}, "rows": [{...}, ...]}`. `columns` is in SQL order and is present for empty results too (use it for the column-order check of read models).
- **Values** are what PDO returns to the legacy app: JSON integers, JSON floats with a fraction kept (`1.0`), strings (numeric text stays a string), `null`. `''` is shown as `null` (`NULL_EMPTY_STRING`) and listed in `empty_strings`.
- **seedFixture must restore `''`** from `empty_strings` (ADR-002 stores `""` and maps it to `null` on output). Seeding `null` instead changes read model results, e.g. in `edge` the `quantity_unit_conversions` rows with `product_id = ''` would turn into default conversions. Sequences: take `max(id)` per table, or read `sqlite_sequence` from `grocy.db` if you need exact AUTOINCREMENT counters (the API key row is id 1; demo/edge ids continue from there).
- **The API key row is part of every fixture** (`oracle-legacy-runner-api-key`, user 1), so contract tests can use the same key against PHP and Next.js.
- **expectReadModelParity:** compare views as multisets (row order is SQLite's natural order, not a contract), numbers numerically, `id` dummy columns included as they are (`-1`, `1`). Evaluate at `manifest.now` for user id 1; `edge` stores `stock_due_soon_days = 7` for user 1, the others use the default `5`.
- **Regeneration:** `oracle/fixtures/_build/build.sh` (deterministic, byte-identical), `oracle/fixtures/_build/check.sh` (also cross-checks the snapshots against the legacy API). Tests should never rebuild fixtures; read the committed files.

## Resolution
