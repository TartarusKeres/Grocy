# P3-05 · API: stock bookings, undo, merge, copy

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-19a](P2-19a-grocycode-parse-format.md) |
| Unblocks | [P5-05](P5-05-pages-products-list-product-barcode-form.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-11](P5-11-pages-stock-journal-journal-summary-spendings-re.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04a](P8-04a-security-smoke-review-base.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Write side of the stock API.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Integration tests against Next.js instead of PHP scenarios + golden files. Grocycode stock-entry targeting uses P2-19a.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/stock-write/**`
- `oracle/golden/stock-write/**`
- `web/src/app/api/stock/bookings/[bookingId]/undo/route.ts`
- `web/src/app/api/stock/products/[productId]/add/route.ts`
- `web/src/app/api/stock/products/[productId]/consume/route.ts`
- `web/src/app/api/stock/products/[productId]/copy/route.ts`
- `web/src/app/api/stock/products/[productId]/inventory/route.ts`
- `web/src/app/api/stock/products/[productId]/merge/[productIdToRemove]/route.ts`
- `web/src/app/api/stock/products/[productId]/open/route.ts`
- `web/src/app/api/stock/products/[productId]/transfer/route.ts`
- `web/src/app/api/stock/products/by-barcode/[barcode]/add/route.ts`
- `web/src/app/api/stock/products/by-barcode/[barcode]/consume/route.ts`
- `web/src/app/api/stock/products/by-barcode/[barcode]/inventory/route.ts`
- `web/src/app/api/stock/products/by-barcode/[barcode]/open/route.ts`
- `web/src/app/api/stock/products/by-barcode/[barcode]/transfer/route.ts`
- `web/src/app/api/stock/transactions/[transactionId]/undo/route.ts`
- `web/src/server/services/stock/bookings-api.ts` (adopted from nobody: shared request handling of the P3-05 booking routes)
- `web/src/app/api/stock/products/by-barcode/[barcode]/bookings.int.test.ts` (adopted from nobody: tests next to owned routes)
- `web/src/app/api/stock/products/[productId]/add/route.int.test.ts` (adopted from P3-04: tests next to owned routes)
- `web/src/app/api/stock/products/[productId]/consume/route.int.test.ts` (adopted from P3-04: tests next to owned routes)
- `web/src/app/api/stock/products/[productId]/copy/route.int.test.ts` (adopted from P3-04: tests next to owned routes)
- `web/src/app/api/stock/products/[productId]/inventory/route.int.test.ts` (adopted from P3-04: tests next to owned routes)
- `web/src/app/api/stock/products/[productId]/open/route.int.test.ts` (adopted from P3-04: tests next to owned routes)
- `web/src/app/api/stock/products/[productId]/transfer/route.int.test.ts` (adopted from P3-04: tests next to owned routes)
- `web/src/app/api/stock/products/[productId]/merge/[productIdToRemove]/route.int.test.ts` (adopted from P3-04: tests next to owned routes)
- `web/src/app/api/stock/bookings/[bookingId]/undo/route.int.test.ts` (adopted from P3-04: tests next to owned routes)
- `web/src/app/api/stock/transactions/[transactionId]/undo/route.int.test.ts` (adopted from P3-04: tests next to owned routes)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-05
- `controllers/Api/StockApiController.php`

## Tasks

- [ ] Add/consume/transfer/inventory/open by product id and by barcode (incl. grocycode stock entry targeting), undo booking/transaction, merge, copy; request validation messages identical to legacy. _(not applicable: ADR-011)_

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `POST /api/stock/products/{productId}/add` (STOCK_PURCHASE) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/{productId}/consume` (STOCK_CONSUME) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/{productId}/transfer` (STOCK_TRANSFER) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/{productId}/inventory` (STOCK_INVENTORY) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/{productId}/open` (STOCK_OPEN) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/{productIdToKeep}/merge/{productIdToRemove}` (STOCK_EDIT) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/{productId}/copy` (STOCK_EDIT) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/by-barcode/{barcode}/add` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/by-barcode/{barcode}/consume` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/by-barcode/{barcode}/transfer` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/by-barcode/{barcode}/inventory` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/products/by-barcode/{barcode}/open` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/bookings/{bookingId}/undo` (STOCK_EDIT) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/stock/transactions/{transactionId}/undo` (STOCK_EDIT) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists**
- 14 routes under `web/src/app/api/stock/`: `products/{id}/add|consume|transfer|inventory|open`, `products/by-barcode/{barcode}/…` (same five), `products/{id}/merge/{idToRemove}`, `products/{id}/copy`, `bookings/{id}/undo`, `transactions/{id}/undo`.
- `web/src/server/services/stock/bookings-api.ts`: `bookingByIdRoute(op)` / `bookingByBarcodeRoute(op)` (route definitions), `bookFromRequest(ctx, op, productId, body)` → the transaction's stock_log rows, `validIntPathIds(values, message)` (FILTER_VALIDATE_INT), `phpEmpty`, `phpBoolArg`, `phpFilterInt`. Body handling is a verbatim port of the StockApiController actions.
- Responses: booking actions answer the stock_log rows of the new transaction (legacy StockTransactions); undo/merge 204; copy `{"created_object_id": n}`; domain errors 400 `{"error_message"}`.
- Tests: `route.int.test.ts` next to each by-id/undo/merge/copy route, `products/by-barcode/[barcode]/bookings.int.test.ts` for all five by-barcode routes (grocycode stock-entry targeting, case-insensitive barcodes, 403 after resolution). Error messages spot-checked against the live oracle.

**Decision**: `p3-05-stock-booking-api` (kept quirks: consume `transactiontype` typo, 'An new amount is required'; deviations: non-numeric amount 400 instead of PHP TypeError 500, by-barcode permission 403 instead of 400, P1-08 body-parse messages).

**Tips for dependants**
- UI (P4/P5 stock pages): the POST response is an array of stock_log rows; use `rows[0].transaction_id` for the "Undo" toast → `POST /api/stock/transactions/{id}/undo`.
- Legacy OpenProduct has no amount <= 0 check (a negative amount books a negative product-opened row); kept as in P2-08.
- Consume ignores `transaction_type` unless `transactiontype` is also sent (legacy typo). The UI should not rely on it.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-8305 · 14 stock write API routes (bookings by id/barcode, undo, merge, copy) over P2-07/P2-08/P2-04 services, shared bookings-api module, integration tests, oracle spot check
- 2026-12-13 · agent-8305 · 14 stock write API routes (bookings by id/barcode, undo, merge, copy) over P2-07/P2-08/P2-04 services, shared bookings-api module, integration tests, oracle spot check
