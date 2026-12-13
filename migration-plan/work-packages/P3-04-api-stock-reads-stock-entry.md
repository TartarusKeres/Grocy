# P3-04 · API: stock reads & stock entry

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-19a](P2-19a-grocycode-parse-format.md) |
| Unblocks | [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-07](P4-07-product-card.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-11](P5-11-pages-stock-journal-journal-summary-spendings-re.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04a](P8-04a-security-smoke-review-base.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Read side of the stock API.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Integration tests against Next.js instead of PHP scenarios + golden files. Grocycode lookups use P2-19a.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/stock-read/**`
- `oracle/golden/stock-read/**`
- `web/src/app/api/stock/bookings/[bookingId]/route.ts`
- `web/src/app/api/stock/entry/[entryId]/route.ts`
- `web/src/app/api/stock/locations/[locationId]/entries/route.ts`
- `web/src/app/api/stock/products/[productId]/entries/route.ts`
- `web/src/app/api/stock/products/[productId]/locations/route.ts`
- `web/src/app/api/stock/products/[productId]/price-history/route.ts`
- `web/src/app/api/stock/products/[productId]/route.ts`
- `web/src/app/api/stock/products/by-barcode/[barcode]/route.ts`
- `web/src/app/api/stock/route.ts`
- `web/src/app/api/stock/transactions/[transactionId]/route.ts`
- `web/src/app/api/stock/volatile/route.ts`
- `web/src/server/services/stock/api.ts` (adopted from nobody: shared helpers of the P3-04 stock API routes)
- `web/src/app/api/stock/**/route.int.test.ts` (adopted from nobody: tests next to owned routes)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-04
- `controllers/Api/StockApiController.php`

## Tasks

- [x] Current stock, volatile stock (due soon days param), product details (incl. by barcode and grocycode), entries, locations, price history, location entries, booking/transaction lookup, stock entry GET/PUT.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/stock` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/entry/{entryId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `PUT /api/stock/entry/{entryId}` (STOCK_EDIT) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/volatile` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/products/{productId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/products/{productId}/entries` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/products/{productId}/locations` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/products/{productId}/price-history` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/products/by-barcode/{barcode}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/locations/{locationId}/entries` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/bookings/{bookingId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/transactions/{transactionId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists**
- 11 route files under `web/src/app/api/stock/` (current stock, volatile, product details, by-barcode, product entries/locations/price-history, location entries, bookings/{id}, transactions/{id}, entry/{id} GET+PUT), each with `route.int.test.ts` (edge fixture, 41 tests).
- `web/src/server/services/stock/api.ts` (shared, reusable by other stock routes): `asGenericError(fn)` (GrocyError → 400 `{"error_message"}`), `pathId`/`requirePathId(value, message)`, `phpFilterTrue` (FILTER_VALIDATE_BOOLEAN), `phpIsNumeric`, `isIsoDate` (port of IsIsoDate), `filterRows(rows, searchParams, { view | table })` (port of FilteredApiResponse: query[]/order/limit/offset), `getStockBooking(ctx, id)`, `getStockTransaction(ctx, transactionId)` (stock_log rows by transaction id, id order; NotFoundError with the legacy text).
- PUT /stock/entry/{id} answers the transaction rows like legacy (`getStockTransaction`).

**Parity**: all 10 GET outputs compared field by field with the live oracle (edge): identical. PUT checked against the oracle's answer for the same body.

**Decision**: `p3-04-stock-read-api` (non-integer path ids → 400 with the service's not-found text instead of legacy 500 TypeErrors; unknown location → 400 instead of 500; missing `open` = false, missing `purchased_date` = null on PUT).

**Tips for dependants**
- P3-05 (stock writes): reuse `asGenericError`, `requirePathId`, `isIsoDate`, `phpIsNumeric` and return `getStockTransaction(ctx, transactionId)` for the legacy `StockTransactions` response.
- Route test pattern: `vi.mock("@/server/api/context")` + `apiRequest/read/routeContext` from `@/server/services/users/testing`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-cb8f · Stock read API (current, volatile, product details incl. barcode/grocycode, entries, locations, price history, location entries, booking/transaction lookup) and stock entry GET/PUT; oracle parity on edge
