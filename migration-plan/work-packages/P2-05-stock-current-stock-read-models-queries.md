# P2-05 · Stock: current stock read models & queries

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L (one to two sessions - split if it grows, PROTOCOL section 8) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| Unblocks | [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P2-16](P2-16-calendar-events-ical.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P6-03](P6-03-demo-mode-demo-data-generator.md) |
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

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-05
- `services/StockService.php (Get* methods)`
- `controllers/StockController.php (Overview, Stockentries)`
- `migration-plan/reference/legacy-schema.sql`

## Tasks

- [ ] Read models for current stock, locations, missing products, volatile status (due soon / overdue / expired, uses user setting `stock_due_soon_days`), substitutions (parent products), splits, overview helper, stock entries helper.
- [ ] Service methods: `getCurrentStock`, `getCurrentStockLocations`, `getCurrentStockLocationContent`, `getDueProducts`, `getExpiredProducts`, `getMissingProducts`, `getProductDetails`, `getProductStockEntries` (FIFO/FEFO ordering, opened first, sub-product substitution), `getProductStockLocations`, `getLocationStockEntries`, `getStockEntry`.
- [ ] Hooks on `stock` and the `stock_next_use` INSTEAD OF triggers (implement as write helpers mapping to `stock`; document if a hook is N/A by design).

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `products_current_substitutions` (38 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `products_volatile_status` (21 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `stock_current` (50 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `stock_current_location_content` (14 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `stock_current_locations` (13 SQL lines, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [ ] `stock_missing_products` (63 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `stock_next_use` (20 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `stock_splits` (28 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `uihelper_stock_current_overview` (91 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `uihelper_stock_entries` (7 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [ ] `stock.prevent_adding_no_own_stock_products_to_stock` (AFTER INSERT, fire order 1/2, RAISE) -> trigger-parity test
- [ ] `stock.set_products_default_location_if_empty_stock` (AFTER INSERT, fire order 2/2) -> trigger-parity test
- [ ] `stock_next_use.stock_next_use_DEL` (INSTEAD OF DELETE, fire order 1/1) -> trigger-parity test
- [ ] `stock_next_use.stock_next_use_INS` (INSTEAD OF INSERT, fire order 1/1) -> trigger-parity test
- [ ] `stock_next_use.stock_next_use_UPD` (INSTEAD OF UPDATE, fire order 1/1) -> trigger-parity test

## Out of scope

- Prices/history (P2-06)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Parity for all 10 read models on all fixtures.

## Notes & pitfalls

- `products_volatile_status` depends on `grocy_user_setting()` - read it from the request user context.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
