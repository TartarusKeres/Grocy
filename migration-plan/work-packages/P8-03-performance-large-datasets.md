# P8-03 · Performance smoke check

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | all P3 |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

No regressions on big households.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Smoke-level check on a generated dataset (no imported legacy data). Size S.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/tests/perf/**`
- `oracle/fixtures-large/**`
- `migration-plan/reports/performance.md`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P8-03
- `.devtools/data_generation_scripts/*`

## Tasks

- [x] Generate large legacy dataset with the `.devtools` scripts (via the legacy runner), import it, benchmark key endpoints/pages vs PHP (p50/p95), add indexes/caches where needed via FIX WPs.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Key endpoints p95 <= legacy p95 x 1.5 (or documented).

## Handoff notes

**What exists**
- `oracle/fixtures-large/large/`: large dataset in the oracle fixture format (grocy.db, storage/, dump/, manifest.json; no views/). `demo` + the `.devtools` generators (500 purchase/consume rounds, 435 recipe copies): stock_log 1,088, recipes 458, recipes_pos 1,326.
- `oracle/fixtures-large/build.sh [stock-rounds] [recipe-rounds]` rebuilds it (~1 min, Docker runner); `generate.php` is the API port of `9999_big_stock.php` / `9999_lots_recipes.php` (seeded mt_rand; timestamp shift applied as SQL after the runner stops).
- `web/tests/perf/seed-large.ts`: raw-imports the dump into `GROCY_MONGODB_URI` (like seedFixture). `bench.ts`: API + raw HTML p50/p95 legacy vs Next.js (sequential). `pages.ts`: Chromium "fully loaded" p50/p95 for 7 pages.
- `migration-plan/reports/performance.md`: verdict yellow, method, tables, findings, reproduce steps.

**Results**
- All 13 read endpoints and all 7 pages within legacy p95 × 1.5 (most faster; /stockjournal and /recipes pages 3× faster).
- Stock add/consume p95 1.4–2.3× legacy (+20–55 ms, < 100 ms). Profiler: add = 105 Mongo ops; stock_log hooks rebuild the price/last-purchased caches 3× per booking; no index on stock_log.transaction_id / stock.stock_id. Handed to FIX-003 (created, todo). Documented as accepted difference for GATE-2.
- For P8-01: GET /api/objects/recipes is 4,852 bytes shorter than legacy on the same rows (not analysed).

**Tips for dependants**
- Benchmark the standalone build (`node .next/standalone/server.js`; copy `.next/static` into `.next/standalone/.next/`), not `next start` (warns with output: standalone). Set GROCY_APP_ROOT, GROCY_FAKE_NOW, GROCY_DISABLE_AUTH=1.
- Legacy pages without login: start the runner with `GROCY_DISABLE_AUTH=true`.
- Mongo profiler (`profile: 2`) around one request is the quickest way to count round trips.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-5c63 · Large dataset (devtools generators via legacy runner), API/page benchmarks legacy vs Next.js, performance report (yellow: stock writes 1.4-2.3x, FIX-003 created)
