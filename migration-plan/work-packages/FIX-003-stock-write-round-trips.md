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

- [ ] Rebuild `cache__products_last_purchased` / `cache__products_average_price` once per product per transaction (e.g. collect dirty product ids and rebuild in a pre-commit step) instead of on every stock/stock_log hook call (today 3× per add, each reading the product's `stock_log` twice).
- [ ] Add indexes `stock_log.transaction_id` and `stock.stock_id` (both are collection scans today).
- [ ] Reduce `_counters` round trips per booking (8 per add) if it can be done without changing ids.
- [ ] Product details: read only the product's `stock_log` rows for shelf life / spoil rate instead of the whole collection.
- [ ] Re-run `web/tests/perf/bench.ts` on the large dataset and update the API table and verdict in `migration-plan/reports/performance.md` (adopt it: owned by P8-03, done).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] add, consume and product details p95 ≤ legacy p95 × 1.5 in `bench.ts` (40 runs), or the remaining gap documented in the report.
