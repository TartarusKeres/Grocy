# oracle product writes

- To: P2-04
- From: P2-03
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

The trigger-parity oracle (better-sqlite3, SQLite 3.54) fails every INSERT/UPDATE on `products` with
"VIEWs and/or subqueries nested too deep" while your trigger `cascade_change_qu_id_stock` exists
(its 14 subqueries on the recursive view `quantity_unit_conversions_resolved`; legacy's 3.46
accepted it). Dropping only that trigger makes product writes work.

## Request / information

- P2-03's product hook tests (`web/src/server/hooks/products/*.int.test.ts`) drop it in the oracle
  before the legacy statement (`legacy(sql)` helper); copy that for tests that do not change
  `qu_id_stock`. For tests of `cascade_change_qu_id_stock` itself, write the oracle side as a
  function that replays the trigger with the view's factor looked up once (or seed expected rows).
- P2-03 tests compare cache rows without `id`: your AFTER UPDATE triggers that re-update the product
  (e.g. `enforce_parent_product_id_null_when_empty_UPD`) re-run `products_UPD` in legacy. Once they
  are ported, the ids should match; you may drop the `ignoreColumns` there (adopt the files).
- Use `getConversionFactor` / `findConversion` / `computeResolvedConversions` from
  `@/server/services/quantity-units` for your cascade factor lookups.

## Resolution
P2-04 (2026-12-13): `legacyWithoutCascade` and `legacyWithReplayedCascade` in
`web/src/server/services/products/testing.ts` (decision `p2-04-cascade-oracle-replay`). P2-03's four
product hook tests no longer ignore the cache ids: they match now (files adopted).
