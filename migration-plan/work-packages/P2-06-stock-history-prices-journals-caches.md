# P2-06 · Stock: history, prices, journals & caches

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md) |
| Unblocks | [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P3-04](P3-04-api-stock-reads-stock-entry.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Price history, last purchase, average price, shelf life and journal views plus their cache collections.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/stock/history/**`
- `web/src/server/readmodels/products_average_price.ts`
- `web/src/server/readmodels/products_current_price.ts`
- `web/src/server/readmodels/products_last_purchased.ts`
- `web/src/server/readmodels/products_price_history.ts`
- `web/src/server/readmodels/stock_average_product_shelf_life.ts`
- `web/src/server/readmodels/stock_edited_entries.ts`
- `web/src/server/readmodels/uihelper_product_details.ts`
- `web/src/server/readmodels/uihelper_stock_journal.ts`
- `web/src/server/readmodels/uihelper_stock_journal_summary.ts`
- `web/src/server/hooks/stock_log/set_products_default_location_if_empty_stock_log.ts`
- `web/src/server/hooks/stock_log/stock_log_DEL.ts`
- `web/src/server/hooks/stock_log/stock_log_INS.ts`
- `web/src/server/hooks/stock_log/stock_log_UPD.ts`
- `web/src/server/readmodels/products_average_price.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/products_current_price.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/products_last_purchased.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/products_price_history.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/stock_average_product_shelf_life.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/stock_edited_entries.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/uihelper_product_details.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/uihelper_stock_journal.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/uihelper_stock_journal_summary.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/hooks/stock_log/*.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/hooks/stock_log/testing.ts` (adopted from nobody: tests next to owned files)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-06
- `services/StockService.php (GetProductPriceHistory)`
- `controllers/StockController.php (Journal, JournalSummary)`
- `controllers/StockReportsController.php`

## Tasks

- [x] Read models listed below; cache collections `cache__products_average_price`, `cache__products_last_purchased` maintained by the `stock_log` hooks.
- [x] Service: `getProductPriceHistory`, journal queries with paging/filtering used by pages, spendings report query (port the raw SQL in `StockReportsController`).

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `products_average_price` (20 SQL lines, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [x] `products_current_price` (26 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `products_last_purchased` (49 SQL lines, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [x] `products_price_history` (23 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `stock_average_product_shelf_life` (19 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `stock_edited_entries` (39 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `uihelper_product_details` (64 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `uihelper_stock_journal` (29 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `uihelper_stock_journal_summary` (20 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [x] `stock_log.set_products_default_location_if_empty_stock_log` (AFTER INSERT, fire order 2/2) -> trigger-parity test
- [x] `stock_log.stock_log_DEL` (AFTER DELETE, fire order 1/1) -> trigger-parity test
- [x] `stock_log.stock_log_INS` (AFTER INSERT, fire order 1/2) -> trigger-parity test
- [x] `stock_log.stock_log_UPD` (AFTER UPDATE, fire order 1/1) -> trigger-parity test

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Parity for all 9 read models; cache contents equal legacy after a sequence of bookings (trigger parity).

## Handoff notes

**What exists**
- `web/src/server/services/stock/history/` (barrel `@/server/services/stock/history`):
  - `views.ts`: the 9 views in TS from raw values: `computeStockEditedEntries`, `computeProductsPriceHistory`, `computeProductsAveragePrice`, `computeProductsLastPurchased`, `computeStockAverageProductShelfLife`, `computeProductsCurrentPrice`, `computeUihelperProductDetails`, `computeUihelperStockJournal`, `computeUihelperStockJournalSummary`. Raw variants (`productsPriceHistoryRaw`, `productsAveragePriceRaw`, `productsLastPurchasedRaw`, `productsCurrentPriceRaw`, `stockAverageProductShelfLifeRaw`) take a `HistoryScope` from `historyScope(repo|StockData)` (whole stock_log) or `productHistoryScope(repo, productId)` (one product + rows sharing its stock_ids).
  - `cache.ts`: `refreshProductHistoryCaches(repo, productId)` = the INSERT OR REPLACE part of stock_log_INS/UPD.
  - `service.ts`: `getProductPriceHistory(ctx, productId)` (StockService::GetProductPriceHistory: `[{date, price, shopping_location}]`, NotFoundError "Product does not exist or is inactive"), `getStockJournal(ctx, { months = 6, productId })` (StockController::Journal query, newest first), `getStockJournalSummary(ctx, { productId, userId, transactionType })`, `getSpendingsReport(ctx, { startDate, endDate, groupBy: product|productgroup|store, productGroup: all|ungrouped|<id> })` (StockReportsController::Spendings SQL, default range = current month), `subtractMonths`.
- Read models: all 9 with parity on empty/demo/edge. Hooks: `stock_log_INS/UPD/DEL`, `set_products_default_location_if_empty_stock_log` with trigger-parity tests (caches after purchase, consume, stock-edit-new, undo, price change, delete; '' vs NULL location and price). Shared test helpers `hooks/stock_log/testing.ts` (`logRow`, `sqlInsert`, `TABLES`).
- P2-05's skipped getProductDetails test now runs and passes (note resolved).

**Decisions**: `p2-06-history-sqlite-semantics` (integer division in average price, tie order of last-purchased price, stock_log_DEL legacy bug kept, per-product hook scope, journal month math).

**Performance**: views load tables and join in memory; all 27 parity tests run in ~9 s. The cache hooks only read one product's stock_log rows.

**Tips for dependants**
- P2-07/P2-08 (bookings): write `stock_log` through the repository; the caches update via the hooks. Undo = update `undone`, which fires stock_log_UPD.
- P5-11 pages: use the service functions above; journal months "All" = 9999 like legacy. The spendings rows are `{id, name, group_id?, group_name?, total}` sorted by name NOCASE.
- P3 API: `/stock/products/{id}/price-history` → `getProductPriceHistory`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-5055 · Ported 9 stock history views (prices, last purchase, shelf life, journals), stock_log cache hooks and history/journal/spendings services with parity tests
