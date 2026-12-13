# P2-04 · Products & barcodes (integrity rules, merge, copy)

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](P2-03-quantity-units-conversion-engine.md) |
| Unblocks | [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-17](P2-17-external-barcode-lookup-plugins.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

All product-level integrity rules and product admin operations.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/products/**`
- `web/src/server/readmodels/product_barcodes_comma_separated.ts`
- `web/src/server/readmodels/product_barcodes_view.ts`
- `web/src/server/readmodels/products_resolved.ts`
- `web/src/server/readmodels/products_view.ts`
- `web/src/server/hooks/product_barcodes/default_qu_INS.ts`
- `web/src/server/hooks/product_barcodes/default_qu_UPD.ts`
- `web/src/server/hooks/product_barcodes/prevent_adding_barcodes_for_not_existing_products.ts`
- `web/src/server/hooks/products/cascade_change_qu_id_stock.ts`
- `web/src/server/hooks/products/cascade_change_qu_id_stock2.ts`
- `web/src/server/hooks/products/cascade_product_removal.ts`
- `web/src/server/hooks/products/default_qu_id_consume.ts`
- `web/src/server/hooks/products/default_qu_id_price.ts`
- `web/src/server/hooks/products/enforce_min_stock_amount_for_cumulated_childs_INS.ts`
- `web/src/server/hooks/products/enforce_min_stock_amount_for_cumulated_childs_UPD.ts`
- `web/src/server/hooks/products/enforce_parent_product_id_null_when_empty_INS.ts`
- `web/src/server/hooks/products/enforce_parent_product_id_null_when_empty_UPD.ts`
- `web/src/server/hooks/products/enfore_product_nesting_level.ts`
- `web/src/server/hooks/products/prevent_self_referenced_parent_product_INS.ts`
- `web/src/server/hooks/products/prevent_self_referenced_parent_product_UPD.ts`
- `web/src/server/hooks/products/products_INS.int.test.ts` (adopted from P2-03: P2-03 note: cache ids now match once P2-04's product UPDATE hooks exist; drop ignoreColumns)
- `web/src/server/hooks/products/products_UPD.int.test.ts` (adopted from P2-03: P2-03 note: cache ids now match once P2-04's product UPDATE hooks exist; drop ignoreColumns)
- `web/src/server/hooks/products/products_default_qu_conversions_INS.int.test.ts` (adopted from P2-03: P2-03 note: cache ids now match once P2-04's product UPDATE hooks exist; drop ignoreColumns)
- `web/src/server/hooks/products/products_default_qu_conversions_UPD.int.test.ts` (adopted from P2-03: P2-03 note: cache ids now match once P2-04's product UPDATE hooks exist; drop ignoreColumns)
- `web/src/server/hooks/products/*.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/product_barcodes/*.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/product_barcodes_comma_separated.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/product_barcodes_view.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/products_resolved.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/products_view.int.test.ts` (adopted from nobody: test next to owned file)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-04
- `services/StockService.php (MergeProducts, CopyProduct, GetProductIdFromBarcode)`
- `migration-plan/reference/legacy-schema.sql (products triggers)`

## Tasks

- [ ] Hooks for parent/child products, nesting level, cumulated min stock, default QU ids, QU stock change cascade (`cascade_change_qu_id_stock` converts amounts in stock, stock_log, recipes_pos, shopping_list, ... - read carefully), cascade delete.
- [ ] Read models `products_resolved`, `products_view`, `product_barcodes_comma_separated`, `product_barcodes_view`.
- [ ] Services `mergeProducts`, `copyProduct`, `getProductIdFromBarcode`.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `product_barcodes_comma_separated` (11 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `product_barcodes_view` (26 SQL lines, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [ ] `products_resolved` (12 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `products_view` (24 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [ ] `product_barcodes.default_qu_INS` (AFTER INSERT, fire order 2/2) -> trigger-parity test
- [ ] `product_barcodes.default_qu_UPD` (AFTER UPDATE, fire order 1/1) -> trigger-parity test
- [ ] `product_barcodes.prevent_adding_barcodes_for_not_existing_products` (AFTER INSERT, fire order 1/2, RAISE) -> trigger-parity test
- [ ] `products.cascade_change_qu_id_stock` (BEFORE UPDATE, fire order 1/2, RAISE) -> trigger-parity test
- [ ] `products.cascade_change_qu_id_stock2` (AFTER UPDATE, fire order 4/6) -> trigger-parity test
- [ ] `products.cascade_product_removal` (AFTER DELETE, fire order 2/2) -> trigger-parity test
- [ ] `products.default_qu_id_consume` (AFTER INSERT, fire order 5/7) -> trigger-parity test
- [ ] `products.default_qu_id_price` (AFTER INSERT, fire order 4/7) -> trigger-parity test
- [ ] `products.enforce_min_stock_amount_for_cumulated_childs_INS` (AFTER INSERT, fire order 6/7) -> trigger-parity test
- [ ] `products.enforce_min_stock_amount_for_cumulated_childs_UPD` (AFTER UPDATE, fire order 5/6) -> trigger-parity test
- [ ] `products.enforce_parent_product_id_null_when_empty_INS` (AFTER INSERT, fire order 7/7) -> trigger-parity test
- [ ] `products.enforce_parent_product_id_null_when_empty_UPD` (AFTER UPDATE, fire order 6/6) -> trigger-parity test
- [ ] `products.enfore_product_nesting_level` (BEFORE UPDATE, fire order 2/2, RAISE) -> trigger-parity test
- [ ] `products.prevent_self_referenced_parent_product_INS` (AFTER INSERT, fire order 1/7, RAISE) -> trigger-parity test
- [ ] `products.prevent_self_referenced_parent_product_UPD` (AFTER UPDATE, fire order 1/6, RAISE) -> trigger-parity test

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] `RAISE(ABORT, ...)` messages reproduced verbatim.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
