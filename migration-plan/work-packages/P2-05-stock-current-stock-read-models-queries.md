# P2-05 · Stock: current stock read models & queries

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| Unblocks | [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P2-19b](P2-19b-grocycode-barcode-images-label-page.md), [P3-04](P3-04-api-stock-reads-stock-entry.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Everything that answers "what is in stock right now".

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/stock/queries/**`
- `web/src/server/readmodels/products_current_substitutions.ts`
- `web/src/server/readmodels/products_volatile_status.ts`
- `web/src/server/readmodels/stock_current.ts`
- `web/src/server/readmodels/stock_current_location_content.ts`
- `web/src/server/readmodels/stock_current_locations.ts`
- `web/src/server/readmodels/stock_missing_products.ts`
- `web/src/server/readmodels/stock_next_use.ts`
- `web/src/server/readmodels/stock_splits.ts`
- `web/src/server/readmodels/uihelper_stock_current_overview.ts`
- `web/src/server/readmodels/uihelper_stock_entries.ts`
- `web/src/server/hooks/stock/prevent_adding_no_own_stock_products_to_stock.ts`
- `web/src/server/hooks/stock/set_products_default_location_if_empty_stock.ts`
- `web/src/server/hooks/stock_next_use/stock_next_use_DEL.ts`
- `web/src/server/hooks/stock_next_use/stock_next_use_INS.ts`
- `web/src/server/hooks/stock_next_use/stock_next_use_UPD.ts`
- `web/src/server/hooks/stock/prevent_adding_no_own_stock_products_to_stock.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/stock/set_products_default_location_if_empty_stock.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/stock_next_use/stock_next_use.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/products_current_substitutions.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/products_volatile_status.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/stock_current.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/stock_current_location_content.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/stock_current_locations.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/stock_missing_products.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/stock_next_use.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/stock_splits.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/uihelper_stock_current_overview.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/uihelper_stock_entries.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/stock_next_use/write-columns.ts` (adopted from nobody: shared column list of the owned stock_next_use INSTEAD OF hooks)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-05
- `services/StockService.php (Get* methods)`
- `controllers/StockController.php (Overview, Stockentries)`
- `migration-plan/reference/legacy-schema.sql`

## Tasks

- [x] Read models for current stock, locations, missing products, volatile status (due soon / overdue / expired, uses user setting `stock_due_soon_days`), substitutions (parent products), splits, overview helper, stock entries helper.
- [x] Service methods: `getCurrentStock`, `getCurrentStockLocations`, `getCurrentStockLocationContent`, `getDueProducts`, `getExpiredProducts`, `getMissingProducts`, `getProductDetails`, `getProductStockEntries` (FIFO/FEFO ordering, opened first, sub-product substitution), `getProductStockLocations`, `getLocationStockEntries`, `getStockEntry`.
- [x] Hooks on `stock` and the `stock_next_use` INSTEAD OF triggers (implement as write helpers mapping to `stock`; document if a hook is N/A by design).

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `products_current_substitutions` (38 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `products_volatile_status` (21 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `stock_current` (50 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `stock_current_location_content` (14 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `stock_current_locations` (13 SQL lines, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [x] `stock_missing_products` (63 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `stock_next_use` (20 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `stock_splits` (28 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `uihelper_stock_current_overview` (91 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `uihelper_stock_entries` (7 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [x] `stock.prevent_adding_no_own_stock_products_to_stock` (AFTER INSERT, fire order 1/2, RAISE) -> trigger-parity test
- [x] `stock.set_products_default_location_if_empty_stock` (AFTER INSERT, fire order 2/2) -> trigger-parity test
- [x] `stock_next_use.stock_next_use_DEL` (INSTEAD OF DELETE, fire order 1/1) -> trigger-parity test
- [x] `stock_next_use.stock_next_use_INS` (INSTEAD OF INSERT, fire order 1/1) -> trigger-parity test
- [x] `stock_next_use.stock_next_use_UPD` (INSTEAD OF UPDATE, fire order 1/1) -> trigger-parity test

## Out of scope

- Prices/history (P2-06)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Parity for all 10 read models on all fixtures.

## Notes & pitfalls

- `products_volatile_status` depends on `grocy_user_setting()` - read it from the request user context.

## Handoff notes

**What exists**
- `web/src/server/services/stock/queries/` (barrel `@/server/services/stock/queries`):
  - `views.ts`: the 10 views computed in TS from raw values: `computeStockCurrent`, `computeStockCurrentLocations`, `computeStockCurrentLocationContent`, `computeStockNextUse`, `computeStockSplits`, `computeStockMissingProducts`, `computeProductsVolatileStatus(repo, { now, dueSoonDays })`, `computeProductsCurrentSubstitutions`, `computeUihelperStockEntries`, `computeUihelperStockCurrentOverview`. Raw variants for building on them: `stockCurrentRaw`, `stockMissingProductsRaw`, `stockNextUseRaw`. Pass a raw repository (`createRepository(ctx, { raw: true })` or a hook's `ctx.repository`), or a `StockData` to share table reads across several views.
  - `service.ts` (ports of StockService getters): `getCurrentStock(ctx, where?)`, `getDueProducts(ctx, days, excludeOverdue)`, `getExpiredProducts`, `getMissingProducts`, `getCurrentStockLocations`, `getCurrentStockLocationContent(ctx, includeOutOfStock)`, `getProductStockEntries(ctx, productId, { locationId, excludeOpened, allowSubproductSubstitution })` (stock_next_use order: default consume location, opened, due, purchased), `getProductStockLocations`, `getLocationStockEntries` (NotFoundError "Location does not exist"), `getStockEntry`, `getProductDetails` (NotFoundError "Product does not exist or is inactive").
  - `sql.ts`: SQLite helpers (`sum`, `min`, `max`, `round2`, `mul`, `div`, `julianDay`, `castInt`, `groupKey`).
- Read models (10): parity on empty/demo/edge. Hooks: `prevent_adding_no_own_stock_products_to_stock`, `set_products_default_location_if_empty_stock`, `stock_next_use_INS/UPD/DEL` (write helpers mapping to `stock`; `hooks/stock_next_use/write-columns.ts`), trigger-parity tests incl. '' vs NULL location.

**Decisions**: `p2-05-stock-views-sqlite-semantics` (bare-column rows, UNION, ROW_NUMBER ties, userfield condition dropped in stock_splits, UTC `date('now')` for due/expired).

**Gaps**
- `getProductDetails` reads P2-06's `uihelper_product_details` (stub): its full test is `it.skipIf(stub)` and runs once P2-06 lands (note sent to P2-06).

**Performance**: every view loads its tables and joins in memory; all 30 parity tests run in ~9 s total, each view on demo well under 200 ms.

**Tips for dependants**
- P2-07/P2-08 (bookings): pick entries with `getProductStockEntries` (legacy consume order) and write stock via `repository.insert/update/delete("stock", …)`; the stock INSERT hooks fire. Writing `stock_next_use` works too (INSTEAD OF hooks).
- Pages/API (P3/P5): stock overview = `uihelper_stock_current_overview` read model; volatile status needs the request user (`stock_due_soon_days`).
- API outputs of `getCurrentStock`/`getMissingProducts` carry a `product` row like legacy.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-587f · Ported 10 current-stock read models (parity empty/demo/edge), 5 stock/stock_next_use hooks (trigger parity) and 11 StockService getters (tested against legacy SQL)
- 2026-12-13 · agent-587f · Ported 10 current-stock read models (parity empty/demo/edge), 5 stock/stock_next_use hooks (trigger parity) and 11 StockService getters (tested against legacy SQL)
- 2026-12-13 · agent-587f · Ported 10 current-stock read models (parity empty/demo/edge), 5 stock/stock_next_use hooks (trigger parity) and 11 StockService getters (tested against legacy SQL)
- 2026-12-13 · agent-587f · Ported 10 current-stock read models (parity empty/demo/edge), 5 stock/stock_next_use hooks (trigger parity) and 11 StockService getters (tested against legacy SQL)
- 2026-12-13 · agent-587f · Ported 10 current-stock read models (parity empty/demo/edge), 5 stock/stock_next_use hooks (trigger parity) and 11 StockService getters (tested against legacy SQL)
- 2026-12-13 · agent-587f · Ported 10 current-stock read models (parity empty/demo/edge), 5 stock/stock_next_use hooks (trigger parity) and 11 StockService getters (tested against legacy SQL)
