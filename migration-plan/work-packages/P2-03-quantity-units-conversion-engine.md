# P2-03 · Quantity units & conversion engine

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L (one to two sessions - split if it grows, PROTOCOL section 8) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P6-03](P6-03-demo-mode-demo-data-generator.md), [P7-01](P7-01-sqlite-mongodb-importer.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The heart of all amount calculations: resolved conversion paths per product, with the same cache semantics as `cache__quantity_unit_conversions_resolved`.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/quantity-units/**`
- `web/src/server/readmodels/product_qu_relations.ts`
- `web/src/server/readmodels/quantity_unit_conversions_resolved.ts`
- `web/src/server/readmodels/quantity_units_resolved.ts`
- `web/src/server/hooks/products/products_DELETE.ts`
- `web/src/server/hooks/products/products_INS.ts`
- `web/src/server/hooks/products/products_UPD.ts`
- `web/src/server/hooks/products/products_default_qu_conversions_INS.ts`
- `web/src/server/hooks/products/products_default_qu_conversions_UPD.ts`
- `web/src/server/hooks/quantity_unit_conversions/qu_conversions_custom_constraint_INS.ts`
- `web/src/server/hooks/quantity_unit_conversions/qu_conversions_custom_constraint_UPD.ts`
- `web/src/server/hooks/quantity_unit_conversions/quantity_unit_conversions_DEL.ts`
- `web/src/server/hooks/quantity_unit_conversions/quantity_unit_conversions_INS.ts`
- `web/src/server/hooks/quantity_unit_conversions/quantity_unit_conversions_UPD.ts`
- `web/src/server/hooks/quantity_units/remove_conversions.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-03
- `migration-plan/reference/legacy-schema.sql (quantity_unit_conversions_resolved is a ~215-line recursive CTE)`
- `migrations/0232.sql`
- `migrations/0225.sql`

## Tasks

- [ ] Implement the resolution algorithm (default conversions, product-specific overrides, transitive closure, path strings like `/1/3/5/`) in TypeScript - graph search, not an aggregation pipeline.
- [ ] Maintain the cache collection from the hooks exactly when the legacy triggers do.
- [ ] Expose a service API `getConversionFactor(productId, fromQuId, toQuId)` used by stock/recipes/shopping list.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `product_qu_relations` (45 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `quantity_unit_conversions_resolved` (215 SQL lines, recursive, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [ ] `quantity_units_resolved` (13 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [ ] `products.products_DELETE` (AFTER DELETE, fire order 1/2) -> trigger-parity test
- [ ] `products.products_INS` (AFTER INSERT, fire order 3/7) -> trigger-parity test
- [ ] `products.products_UPD` (AFTER UPDATE, fire order 3/6) -> trigger-parity test
- [ ] `products.products_default_qu_conversions_INS` (AFTER INSERT, fire order 2/7) -> trigger-parity test
- [ ] `products.products_default_qu_conversions_UPD` (AFTER UPDATE, fire order 2/6) -> trigger-parity test
- [ ] `quantity_unit_conversions.qu_conversions_custom_constraint_INS` (BEFORE INSERT, fire order 1/1, RAISE) -> trigger-parity test
- [ ] `quantity_unit_conversions.qu_conversions_custom_constraint_UPD` (BEFORE UPDATE, fire order 1/1, RAISE) -> trigger-parity test
- [ ] `quantity_unit_conversions.quantity_unit_conversions_DEL` (AFTER DELETE, fire order 1/1) -> trigger-parity test
- [ ] `quantity_unit_conversions.quantity_unit_conversions_INS` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [ ] `quantity_unit_conversions.quantity_unit_conversions_UPD` (AFTER UPDATE, fire order 1/1) -> trigger-parity test
- [ ] `quantity_units.remove_conversions` (AFTER DELETE, fire order 1/1) -> trigger-parity test

## Out of scope

- Product integrity triggers (P2-04)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Parity on all fixtures incl. `edge` (chains, cycles, product overrides).
- [ ] Performance: resolving all products of the `demo` fixture < 200 ms.

## Notes & pitfalls

- Several product triggers belong to P2-04; coordinate firing order via the registry (already fixed by P1-02).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
