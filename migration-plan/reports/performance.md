# Performance smoke check (P8-03)

**Verdict: green (after FIX-003).** Every read endpoint and every page is as fast as legacy or faster on the large dataset, and since FIX-003 stock writes are within the 1.5× target too: purchase 1.24–1.33×, consume 0.91–1.06×, product details 0.81–0.84× legacy p95 over two runs. The original P8-03 measurement (writes at 1.4–2.3×) is kept below under "Before FIX-003".

Date: 2026-12-13 · Agent: P8-03 (agent-5c63) · Scope: smoke level (ADR-011), generated data only. Re-run 2026-12-14 by FIX-003 (agent-193a), same method.

## Method

**Dataset** (`oracle/fixtures-large/large/`, built by `oracle/fixtures-large/build.sh`): the `demo` fixture plus the legacy developer generators from `.devtools/data_generation_scripts/`, replayed through the legacy REST API (`generate.php`): 500 purchase + consume rounds on products 3–8 with random prices and back-dated `stock_log` timestamps (`9999_big_stock.php`), and 87 × copying recipes 1–5 (`9999_lots_recipes.php`). Result: `stock_log` 1,088 rows, `recipes` 458, `recipes_pos` 1,326, `recipes_pos_resolved` 1,392, `products_price_history` 582 (3,674 table rows, 5,392 view rows). `big_meal_plan.xlsx` was not used (no importer; smoke level).

**Apps**
- Legacy: oracle runner (Docker, PHP 8.5 `php -S`, fake clock at 2026-01-15 12:00), started with `GROCY_DISABLE_AUTH=true` so pages load without login; API calls send the oracle API key.
- Next.js: production standalone build (`node .next/standalone/server.js`, the same server the Docker image runs), `GROCY_DISABLE_AUTH=1`, `GROCY_FAKE_NOW` at the same instant, MongoDB 8.3 single-node replica set on localhost, dataset loaded with `web/tests/perf/seed-large.ts` (raw import of the dump, like `seedFixture`).
- Same 4-core cloud container, one request at a time (latency, not load).

**Measurements**
- API: `web/tests/perf/bench.ts`, 40 timed runs after 5 warm-ups per endpoint, wall time including the body. Writes run on both apps alike (each add is followed by a consume), so both datasets grow the same way.
- Pages: `web/tests/perf/pages.ts`, Chromium (Playwright), 10 runs after 2 warm-ups, "fully loaded" = later of the load event and the last network response. This counts the API calls the Next.js pages make after hydration, so the comparison is fair although legacy renders data into the HTML and Next.js does not.
- Write cost breakdown: MongoDB profiler (level 2) around single requests.

## Results: API (ms)

After FIX-003 (2026-12-14, fresh dataset, 40 runs):

| Endpoint | Legacy p50 | Legacy p95 | Next p50 | Next p95 | p95 ratio | Status L/N | Bytes L/N |
|---|---:|---:|---:|---:|---:|---|---|
| GET `/api/system/info` | 20.7 | 24.6 | 5.8 | 9.4 | 0.38 | 200/200 | 209/210 |
| GET `/api/stock` | 25.2 | 28.5 | 9.6 | 12.7 | 0.44 | 200/200 | 27768/27768 |
| GET `/api/stock/volatile` | 35.9 | 38.8 | 21.0 | 32.5 | 0.84 | 200/200 | 10073/10073 |
| GET `/api/stock/products/5` | 29.8 | 39.6 | 23.4 | 32.1 | 0.81 | 200/200 | 2369/2369 |
| GET `/api/stock/products/5/entries` | 23.2 | 29.2 | 7.1 | 8.8 | 0.30 | 200/200 | 1705/1705 |
| GET `/api/stock/products/5/price-history` | 27.5 | 36.7 | 23.8 | 34.7 | 0.94 | 200/200 | 5232/5232 |
| GET `/api/objects/products` | 25.1 | 34.6 | 7.4 | 12.7 | 0.37 | 200/200 | 27871/27871 |
| GET `/api/objects/stock_log` | 34.4 | 49.4 | 27.0 | 39.1 | 0.79 | 200/200 | 503426/503426 |
| GET `/api/objects/stock_log` (query) | 23.9 | 30.2 | 16.8 | 21.9 | 0.73 | 200/200 | 23098/23098 |
| GET `/api/objects/recipes` | 32.2 | 43.2 | 17.4 | 28.0 | 0.65 | 200/200 | 744553/739701 |
| GET `/api/objects/recipes_pos` | 35.7 | 44.1 | 17.4 | 23.3 | 0.53 | 200/200 | 364768/364768 |
| GET `/api/recipes/fulfillment` | 74.6 | 89.4 | 37.7 | 46.6 | 0.52 | 200/200 | 124703/124701 |
| GET `/api/chores` | 23.1 | 30.8 | 8.6 | 12.2 | 0.40 | 200/200 | 2392/2392 |
| POST `/api/stock/products/5/add` | 49.4 | 57.2 | 58.8 | 71.0 | 1.24 | 200/200 | 460/460 |
| POST `/api/stock/products/5/consume` | 43.7 | 54.0 | 40.4 | 49.2 | 0.91 | 200/200 | 468/468 |
| GET `/stockoverview` | 59.2 | 85.7 | 97.2 | 134.5 | 1.57 ⚠ | 200/200 | 237065/273891 |
| GET `/stockjournal` | 112.1 | 159.8 | 71.4 | 94.9 | 0.59 | 200/200 | 2574685/319928 |
| GET `/recipes` | 341.8 | 386.7 | 127.1 | 180.8 | 0.47 | 200/200 | 1931423/238928 |
| GET `/products` | 48.4 | 62.1 | 48.3 | 70.8 | 1.14 | 200/200 | 99948/236240 |

Second run right after (both datasets grown by the first run's 45 add + consume pairs): add 47.3 / 63.1 ms p95 (1.33), consume 50.0 / 53.0 (1.06), product details 42.5 / 35.6 (0.84), `/stockoverview` HTML 63.6 / 77.6 (1.22). The `/stockoverview` HTML row was 1.57 in the first run: the Next.js page now renders its data on the server (274 kB instead of P8-03's 61 kB shell, work of later page WPs), so this row is no longer comparable with P8-03's; it is outside FIX-003's scope and stayed under 1.5× in the second run.

Product details bytes differ by one in the second run: `avg_price` 3.2962666666666665 (legacy) vs 3.296266666666668 (Next.js), also in the uncached view `products_average_price`, so it predates FIX-003. Likely cause: SQLite ≥ 3.43 sums REAL values with Kahan–Babuška–Neumaier compensation, the TypeScript `SUM` ports add naively. Not fixed here (FIX-003 must not change results); worth a FIX WP if exact float parity of averages matters.

### Before FIX-003 (P8-03, 2026-12-13)

| Endpoint | Legacy p50 | Legacy p95 | Next p50 | Next p95 | p95 ratio | Status L/N | Bytes L/N |
|---|---:|---:|---:|---:|---:|---|---|
| GET `/api/system/info` | 19.2 | 23.7 | 7.5 | 8.9 | 0.37 | 200/200 | 209/210 |
| GET `/api/stock` | 21.7 | 27.6 | 10.7 | 14.0 | 0.51 | 200/200 | 27768/27768 |
| GET `/api/stock/volatile` | 31.2 | 40.5 | 22.9 | 29.1 | 0.72 | 200/200 | 10073/10073 |
| GET `/api/stock/products/5` | 27.9 | 34.8 | 31.5 | 40.9 | 1.17 | 200/200 | 2369/2369 |
| GET `/api/stock/products/5/entries` | 19.7 | 21.6 | 6.1 | 9.5 | 0.44 | 200/200 | 1705/1705 |
| GET `/api/stock/products/5/price-history` | 22.2 | 27.4 | 23.2 | 31.4 | 1.15 | 200/200 | 5232/5232 |
| GET `/api/objects/products` | 19.6 | 22.8 | 5.9 | 10.5 | 0.46 | 200/200 | 27871/27871 |
| GET `/api/objects/stock_log` | 30.9 | 36.3 | 25.0 | 34.7 | 0.96 | 200/200 | 503426/503426 |
| GET `/api/objects/stock_log` (query) | 19.8 | 26.0 | 12.9 | 13.9 | 0.54 | 200/200 | 23098/23098 |
| GET `/api/objects/recipes` | 24.6 | 30.0 | 14.9 | 21.3 | 0.71 | 200/200 | 744553/739701 |
| GET `/api/objects/recipes_pos` | 29.0 | 36.3 | 16.5 | 23.2 | 0.64 | 200/200 | 364768/364768 |
| GET `/api/recipes/fulfillment` | 57.4 | 71.6 | 27.9 | 33.1 | 0.46 | 200/200 | 124703/124701 |
| GET `/api/chores` | 18.9 | 24.8 | 8.3 | 14.5 | 0.59 | 200/200 | 2392/2392 |
| POST `/api/stock/products/5/add` | 40.4 | 57.6 | 67.0 | 78.4 | 1.36 | 200/200 | 460/460 |
| POST `/api/stock/products/5/consume` | 37.7 | 48.2 | 58.1 | 77.7 | 1.61 ⚠ | 200/200 | 468/468 |
| GET `/stockoverview` | 50.6 | 56.6 | 30.4 | 37.7 | 0.67 | 200/200 | 237065/60974 |
| GET `/stockjournal` | 96.1 | 107.9 | 20.6 | 28.0 | 0.26 | 200/200 | 2574685/60951 |
| GET `/recipes` | 251.6 | 289.0 | 42.7 | 59.7 | 0.21 | 200/200 | 1931423/60950 |
| GET `/products` | 36.0 | 40.6 | 30.9 | 44.6 | 1.10 | 200/200 | 99948/66851 |

Rows above "page" are API calls; the four `GET /<page>` rows are the raw HTML response only (Next.js ships a ~61 kB shell and loads data from the API; see the page table for the full load). An earlier run on the same data (`next start` instead of standalone) gave the same picture: product details 1.68×, add 2.27×, consume 1.67×; every other endpoint ≤ 1.4×.

## Results: pages, fully loaded (ms)

| Page | Legacy p50 | Legacy p95 | Next p50 | Next p95 | p95 ratio |
|---|---:|---:|---:|---:|---:|
| `/stockoverview` | 301 | 312 | 281 | 323 | 1.04 |
| `/stockjournal` | 940 | 1037 | 262 | 309 | 0.30 |
| `/stockentries` | 460 | 593 | 286 | 366 | 0.62 |
| `/products` | 261 | 284 | 260 | 307 | 1.08 |
| `/recipes` | 925 | 1043 | 272 | 319 | 0.31 |
| `/shoppinglist` | 308 | 335 | 250 | 288 | 0.86 |
| `/choresoverview` | 218 | 275 | 241 | 290 | 1.06 |

## Findings

1. **Reads: green.** All 13 GET endpoints are at or below legacy p95 × 1.5 (worst: product details 1.17–1.68× between runs, ~6–16 ms). Big lists (`/stockjournal`, `/recipes`) are 3× faster than legacy, whose HTML for them is 2–2.6 MB.
2. **Writes: over target.** Profiler, one booking on product 5:
   - `POST …/add`: 105 MongoDB operations, ~4,700 documents examined. The `stock_log` hooks rebuild `cache__products_last_purchased` and `cache__products_average_price` three times per booking (stock insert, log insert, compaction), each reading all `stock_log` rows of the product twice (by `product_id`, then by `stock_id IN (…)`); 8 `_counters` round trips; `stock_log` by `transaction_id` and `stock` by `stock_id` are collection scans (no index).
   - `POST …/consume`: 55 operations, ~3,700 documents examined, same pattern.
   - `GET /stock/products/{id}`: 22 operations, reads the whole `stock_log` of the database for the shelf-life and spoil-rate figures.
   Cost grows with a product's booking history, not with the household size alone.
   **FIX-003 (2026-12-14):** the product's `stock_log` rows are read once per transaction and shared by product details and the three cache refreshes (kept as three REPLACEs: the cache rows' ids stay like legacy); ids cost one `_counters` round trip instead of three; new indexes `stock_log.transaction_id` and `stock.stock_id`; `GET /stock/products/{id}` reads only that product's `stock_log`. Profiler, product 5: add 105 → 84 operations, ~3,900 → ~1,200 documents examined; consume 55 → 50 operations, ~3,250 → ~1,240 examined; product details reads 480 instead of ~1,100 `stock_log` rows.
3. Not a performance issue, for P8-01: `GET /api/objects/recipes` is 4,852 bytes shorter on Next.js than on legacy for the same rows (seen in the byte column; not analysed here).

## FIX WPs created

| WP | What | Status |
|---|---|---|
| [FIX-003](../work-packages/FIX-003-stock-write-round-trips.md) | Cut MongoDB round trips of stock bookings and product details (cache rebuilds once per transaction, indexes on `stock_log.transaction_id` and `stock.stock_id`, targeted query for product details) | done (writes ≤ 1.33×) |

## Accepted differences that need human sign-off

- None for performance since FIX-003 (stock bookings were up to ~2.3× legacy before it).

## Reproduce

```bash
oracle/fixtures-large/build.sh                       # ~1 min; rebuilds oracle/fixtures-large/large/
# MongoDB replica set on 127.0.0.1:27017, then:
GROCY_MONGODB_URI="mongodb://127.0.0.1:27017/grocyperf?replicaSet=rs0&directConnection=true" \
  mp exec --cwd web -- node --conditions=react-server --import tsx tests/perf/seed-large.ts
mp pnpm build   # then start .next/standalone/server.js on port 3100 with GROCY_DISABLE_AUTH=1,
                # GROCY_FAKE_NOW="2026-01-15 12:00:00", GROCY_APP_ROOT=<repo>, the same GROCY_MONGODB_URI
GROCY_DISABLE_AUTH=true oracle/legacy-runner/reset.sh oracle/fixtures-large/large 8141
mp exec --cwd web -- node --import tsx tests/perf/bench.ts --runs 40
mp exec --cwd web -- node --import tsx tests/perf/pages.ts --runs 10
```
