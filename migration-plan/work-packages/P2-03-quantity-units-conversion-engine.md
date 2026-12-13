# P2-03 · Quantity units & conversion engine

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md) |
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
- `web/src/server/hooks/products/products_DELETE.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/products/products_INS.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/products/products_UPD.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/products/products_default_qu_conversions_INS.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/products/products_default_qu_conversions_UPD.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/quantity_unit_conversions/qu_conversions_custom_constraint_INS.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/quantity_unit_conversions/qu_conversions_custom_constraint_UPD.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/quantity_unit_conversions/quantity_unit_conversions_DEL.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/quantity_unit_conversions/quantity_unit_conversions_INS.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/quantity_unit_conversions/quantity_unit_conversions_UPD.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/hooks/quantity_units/remove_conversions.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/readmodels/product_qu_relations.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/readmodels/quantity_unit_conversions_resolved.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))
- `web/src/server/readmodels/quantity_units_resolved.int.test.ts` (adopted from nobody: parity tests of P2-03's own read models and hooks (convention: next to the source))

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-03
- `migration-plan/reference/legacy-schema.sql (quantity_unit_conversions_resolved is a ~215-line recursive CTE)`
- `migrations/0232.sql`
- `migrations/0225.sql`

## Tasks

- [x] Implement the resolution algorithm (default conversions, product-specific overrides, transitive closure, path strings like `/1/3/5/`) in TypeScript - graph search, not an aggregation pipeline.
- [x] Maintain the cache collection from the hooks exactly when the legacy triggers do.
- [x] Expose a service API `getConversionFactor(productId, fromQuId, toQuId)` used by stock/recipes/shopping list.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `product_qu_relations` (45 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `quantity_unit_conversions_resolved` (215 SQL lines, recursive, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [x] `quantity_units_resolved` (13 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [x] `products.products_DELETE` (AFTER DELETE, fire order 1/2) -> trigger-parity test
- [x] `products.products_INS` (AFTER INSERT, fire order 3/7) -> trigger-parity test
- [x] `products.products_UPD` (AFTER UPDATE, fire order 3/6) -> trigger-parity test
- [x] `products.products_default_qu_conversions_INS` (AFTER INSERT, fire order 2/7) -> trigger-parity test
- [x] `products.products_default_qu_conversions_UPD` (AFTER UPDATE, fire order 2/6) -> trigger-parity test
- [x] `quantity_unit_conversions.qu_conversions_custom_constraint_INS` (BEFORE INSERT, fire order 1/1, RAISE) -> trigger-parity test
- [x] `quantity_unit_conversions.qu_conversions_custom_constraint_UPD` (BEFORE UPDATE, fire order 1/1, RAISE) -> trigger-parity test
- [x] `quantity_unit_conversions.quantity_unit_conversions_DEL` (AFTER DELETE, fire order 1/1) -> trigger-parity test
- [x] `quantity_unit_conversions.quantity_unit_conversions_INS` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [x] `quantity_unit_conversions.quantity_unit_conversions_UPD` (AFTER UPDATE, fire order 1/1) -> trigger-parity test
- [x] `quantity_units.remove_conversions` (AFTER DELETE, fire order 1/1) -> trigger-parity test

## Out of scope

- Product integrity triggers (P2-04)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Parity on all fixtures incl. `edge` (chains, cycles, product overrides).
- [x] Performance: resolving all products of the `demo` fixture < 200 ms.

## Notes & pitfalls

- Several product triggers belong to P2-04; coordinate firing order via the registry (already fixed by P1-02).

## Handoff notes

**What exists** (`web/src/server/services/quantity-units/`, barrel `@/server/services/quantity-units`)
- `resolve.ts`: `resolveConversions(input)` = the recursive view `quantity_unit_conversions_resolved` as a pure graph search (stored values, view order). `sqlEquals`, `compareStored`, `emptyToNull`.
- `conversions.ts`: `loadResolveInput(repo)`, `computeResolvedConversions(repo)` (pass a raw repository: `ctx.repository` in hooks, `createRepository(ctx, { raw: true })` elsewhere), cache refreshers `refreshProductConversionCache(repo, productId)` and `refreshUnitConversionCache(repo, quA, quB)`, service API `getConversionFactor(ctx, productId, fromQuId, toQuId)` → number | null and `findConversion(...)` → cache row | null (legacy `cache__quantity_unit_conversions_resolved()->where(product_id, from, to)->fetch()`).
- `relations.ts`: `computeQuantityUnitsResolved`, `computeProductQuRelations`. `triggers.ts`: trigger bodies (`assertConversionIsUnique`, `createDefaultProductConversions`, `inverseFactor`, `sqlFilterValue`, `ifNullFilter`). `sqlite-real.ts`: `sqliteRealToText` (SQLite REAL → TEXT).
- Read models `quantity_unit_conversions_resolved`, `quantity_units_resolved`, `product_qu_relations`: row-for-row parity incl. order on empty/demo/edge.
- 11 hooks (products_INS/UPD/DELETE, products_default_qu_conversions_INS/UPD, qu_conversions_custom_constraint_INS/UPD, quantity_unit_conversions_INS/UPD/DEL, remove_conversions), each with a trigger-parity test.

**Performance**: resolving the whole demo fixture takes a few ms (asserted < 200 ms in `resolve.test.ts`). Every conversion/product write recomputes the full view once per cache refresh; fine at legacy data sizes.

**Decisions** (`mp decide`): `p2-03-resolver-sqlite-semantics` (SQLite tie-breaking replayed; `''` product ids form their own product in the view), `p2-03-cache-factor-text` (cache factor written as SQLite 3.54 text; seeded rows keep 3.46 15-digit text: always `Number()` it), `p2-03-oracle-cascade-change-qu-id-stock` (product hook tests drop that trigger in the oracle).

**Notes**: P2-04 `oracle-product-writes`: the oracle cannot run any product write while `cascade_change_qu_id_stock` exists; workaround in P2-03's product tests (`legacy(sql)` helper).

**Tips for dependants**
- Stock/recipes/shopping list: read factors with `getConversionFactor` (cache, like legacy PHP); for amounts `amount_in_to = amount_in_from * factor`. A product always has a `stock → stock` row with factor 1.
- Views that join `cache__quantity_unit_conversions_resolved` (stock_current, products_view, recipes_pos_resolved, uihelper_*): the cache is maintained by the hooks; never write it yourself. Parse `factor` (TEXT) with `Number()`.
- Product hook parity tests: copy the `legacy(sql)` helper and the cache `ignoreColumns: ["id"]` option from `hooks/products/products_UPD.int.test.ts` until P2-04 lands.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-3fc6 · Ported the QU conversion resolver (graph search replaying SQLite semantics), 3 read models and 11 hooks with parity tests; getConversionFactor service API
- 2026-12-13 · agent-3fc6 · Ported the QU conversion resolver (graph search replaying SQLite semantics), 3 read models and 11 hooks with parity tests; getConversionFactor service API
