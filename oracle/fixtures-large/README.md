# oracle/fixtures-large – large datasets for performance checks (P8-03)

| Path | What |
|---|---|
| `build.sh` | builds `large/` with the legacy runner (~1 min): `demo` fixture + `generate.php`, then the P0-02 exporter |
| `generate.php` | port of `.devtools/data_generation_scripts/9999_big_stock.php` and `9999_lots_recipes.php` through the legacy REST API (seeded `mt_rand`) |
| `large/` | `grocy.db`, `storage/`, `dump/<table>.json`, `manifest.json` in the `oracle/fixtures` format (no `views/`) |

`large`: 500 purchase + consume rounds on products 3–8 (stock_log 1,088 rows, back-dated up to 500 days) and 435 recipe copies (recipes 458, recipes_pos 1,326). Instant 2026-01-15 12:00:00 UTC, like the fixtures. Arguments `build.sh [stock-rounds] [recipe-rounds]` scale it.

Use: `GROCY_DISABLE_AUTH=true oracle/legacy-runner/reset.sh oracle/fixtures-large/large <port>` for legacy, `web/tests/perf/seed-large.ts` for MongoDB, `web/tests/perf/bench.ts` and `pages.ts` to compare. Results: `migration-plan/reports/performance.md`.

Migration tooling only: removed at cutover with the rest of `oracle/` (P8-06).
