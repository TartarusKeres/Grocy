# FIX-003 · Cut MongoDB round trips of stock bookings and product details

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX found by P8-03: `reports/performance.md` (stock add/consume p95 1.4–2.3× legacy on the large dataset) |

## Goal

Bring `POST /api/stock/products/{id}/add|consume` and `GET /api/stock/products/{id}` to at most legacy p95 × 1.5 on `oracle/fixtures-large/large`, without changing any result (trigger and read-model parity tests stay green unchanged).

## Owns (exclusive write scope)

- `web/src/server/hooks/stock_log/**`
- `web/src/server/services/stock/history/**`
- `web/src/server/services/stock/bookings/**`
- `web/src/server/readmodels/uihelper_product_details.ts`
- `web/src/server/db/models/stock.ts`
- `web/src/server/db/models/stock_log.ts`
- `web/src/server/db/transaction.ts` (adopted from P1-04: FIX-003: per-transaction scratch state (transactionLocal) for the stock_log cache scope and id allocation)
- `web/src/server/db/counters.ts` (adopted from P1-04: FIX-003: fewer _counters round trips per id)
- `migration-plan/reports/performance.md` (adopted from P8-03: FIX-003: re-run bench, update API table and verdict)
- `web/src/server/db/models/models-a.int.test.ts` (adopted from P1-05: FIX-003: expect the new stock.stock_id and stock_log.transaction_id indexes)

## Read first

- `migration-plan/reports/performance.md` (Findings 2: profiler counts per request)
- `web/tests/perf/` (bench.ts, seed-large.ts) and the "Reproduce" section of the report

## Tasks

- [x] Rebuild `cache__products_last_purchased` / `cache__products_average_price` once per product per transaction (e.g. collect dirty product ids and rebuild in a pre-commit step) instead of on every stock/stock_log hook call (today 3× per add, each reading the product's `stock_log` twice).
- [x] Add indexes `stock_log.transaction_id` and `stock.stock_id` (both are collection scans today).
- [x] Reduce `_counters` round trips per booking (8 per add) if it can be done without changing ids.
- [x] Product details: read only the product's `stock_log` rows for shelf life / spoil rate instead of the whole collection.
- [x] Re-run `web/tests/perf/bench.ts` on the large dataset and update the API table and verdict in `migration-plan/reports/performance.md` (adopt it: owned by P8-03, done).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] add, consume and product details p95 ≤ legacy p95 × 1.5 in `bench.ts` (40 runs), or the remaining gap documented in the report.

## Handoff notes

**What exists**
- `services/stock/history/views.ts`: `productHistoryScope` reads a product's `stock_log` rows (plus rows sharing their stock_ids) once per transaction attempt; later calls are served from memory. `trackStockLogWrite(row, deleted?)` keeps that copy equal to the table; the stock_log INS/UPD/DEL hooks call it.
- `db/transaction.ts`: `transactionLocal(key, init)` = per-attempt scratch state (undefined outside a transaction, empty again on retry).
- `db/counters.ts`: `allocateId` = one `findOneAndUpdate` (pipeline max(seq, largest id) + 1); the largest-id read only on a table's first allocation per transaction. Ids unchanged.
- Indexes `ix_stock_stock_id` (stock.stock_id) and `ix_stock_log_transaction_id` (created by syncIndexes at startup).
- `uihelper_product_details` read model with `where: { id: <number> }` (GetProductDetails) computes only that product from its own stock_log rows.

**Results** (bench.ts, large dataset, 40 runs, 2 runs): add 1.24–1.33×, consume 0.91–1.06×, product details 0.81–0.84× legacy p95. Profiler add 105 → 84 ops, ~3,900 → ~1,200 docs examined. Report updated: verdict green.

**Decisions / deviations**
- `fix-003-cache-refresh-per-write`: caches are still refreshed on every stock_log write (REPLACE gives new ids, legacy parity); only the reads are shared per transaction.

**Tips for dependants**
- Any code that writes `stock_log` must go through the repository so the stock_log hooks fire; a raw driver write inside a transaction would leave `productHistoryScope`'s copy stale.
- Found, not fixed: `avg_price` differs in the last float digits from legacy (SQLite ≥ 3.43 uses compensated SUM for REAL; the TS ports add naively). Predates FIX-003; see the report.

## Work log

- 2026-12-14 · agent-193a · Cache hooks and product details share one stock_log read per transaction; allocateId 1 round trip; indexes stock.stock_id, stock_log.transaction_id; single-product details; bench: add 1.24-1.33x, consume 0.91-1.06x, details 0.81-0.84x legacy p95
