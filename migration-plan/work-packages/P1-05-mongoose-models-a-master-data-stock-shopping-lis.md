# P1-05 · Mongoose models A: master data, stock, shopping list, caches

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-04](P1-04-mongodb-data-layer-core-connection-ids-transacti.md) |
| Unblocks | [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Exact MongoDB equivalents of the listed legacy tables.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/db/models/locations.ts`
- `web/src/server/db/models/shopping_locations.ts`
- `web/src/server/db/models/product_groups.ts`
- `web/src/server/db/models/quantity_units.ts`
- `web/src/server/db/models/quantity_unit_conversions.ts`
- `web/src/server/db/models/products.ts`
- `web/src/server/db/models/product_barcodes.ts`
- `web/src/server/db/models/stock.ts`
- `web/src/server/db/models/stock_log.ts`
- `web/src/server/db/models/shopping_list.ts`
- `web/src/server/db/models/shopping_lists.ts`
- `web/src/server/db/models/cache__products_average_price.ts`
- `web/src/server/db/models/cache__products_last_purchased.ts`
- `web/src/server/db/models/cache__quantity_unit_conversions_resolved.ts`
- `web/src/server/db/schema.ts` (adopted from P1-04: add shared helpers checkIn() and addUniqueIndexes() for the P1-05/P1-06 models)
- `web/src/server/db/models/models-a.int.test.ts` (adopted from nobody: per-model tests (columns, defaults, required, CHECK, unique, indexes) for the P1-05 models)
- `web/src/server/db/__tests__/startup.int.test.ts` (adopted from P1-04: the index-sync test assumed products is a stub; P1-05 implements it, so use the dropped (ADR-011) batteries stub instead)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-05
- `migration-plan/reference/legacy-schema.sql`
- `migration-plan/reference/db-tables.md`
- `migration-plan/architecture/data-model.md`

## Tasks

- [ ] One model per table, field names and order identical to the final SQLite schema; SQLite type affinity -> Mongoose type (INTEGER/REAL -> Number, TEXT/DATE/DATETIME -> String, booleans stay numeric 0/1). _(not applicable: ADR-011)_
- [ ] Defaults identical to SQLite `DEFAULT` clauses; `NOT NULL` -> required; `UNIQUE` (incl. composite and `COLLATE NOCASE`) -> unique indexes (case-insensitive via collation); `CHECK` constraints -> validators producing the same error text where the legacy API surfaces it. _(not applicable: ADR-011)_
- [x] Indexes equivalent to legacy `CREATE INDEX` statements.
- [x] Unit tests per model: defaults, required, uniqueness.

## Out of scope

- Triggers/hooks (Phase 2)
- Cache maintenance logic (P2-03, P2-06)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every table in this list maps 1:1 (checked by a test comparing model paths against `reference/legacy-schema.sql` columns).

## Notes & pitfalls

- Columns that SQLite would silently accept with a wrong type (e.g. text in INTEGER) will be rejected by Mongoose casting; this divergence is accepted (ADR-002).

## Handoff notes

**What exists**: real Mongoose models (built with P1-04's `legacySchema`/`legacyModel`) in `web/src/server/db/models/` for `locations`, `shopping_locations`, `product_groups`, `quantity_units`, `quantity_unit_conversions`, `products`, `product_barcodes`, `stock`, `stock_log`, `shopping_list`, `shopping_lists`, `cache__products_average_price`, `cache__products_last_purchased`, `cache__quantity_unit_conversions_resolved`. Exported under the table name, typed `LegacyModel<"<table>">`, already in the registry.

**Mapping**: paths in legacy column order; TEXT/DATE/DATETIME -> String, numeric types -> Number; NOT NULL -> required; defaults from TABLE_SCHEMA (P1-04); CHECK IN -> enum validator with the SQLite message (`CHECK constraint failed: due_type IN (1, 2)`).

**Indexes**: unique `ux_<table>_<cols>` (partial: NULL never conflicts, '' does; BINARY/case-sensitive like the final schema); legacy `ix_products_performance1/2`, `ix_stock_performance1`, `ix_stock_log_performance1/2`, `ix_cache__quantity_unit_conversions_resolved_performance1`. `syncModelIndexes` creates them.

**Adopted**: `db/schema.ts` (+ `checkIn()`, `addUniqueIndexes()`, for P1-06 too), `db/__tests__/startup.int.test.ts` (stub assertion moved from `products` to `batteries`), new `db/models/models-a.int.test.ts` (columns 1:1 vs TABLE_SCHEMA, types, required, defaults, indexes, CHECK, UNIQUE incl. NULL/'' semantics).

**Decision**: `p1-05-model-mapping` (types, partial unique indexes, `ix_products_performance2` expression index -> (parent_product_id, active)).

**Tips**: Mongoose casts '' to null for Number paths when hydrating; read models that must see '' in numeric columns (e.g. `quantity_unit_conversions.product_id`) should use `createRepository(ctx, { raw: true })`. The repository writes raw documents and only runs validators, so the Mongoose types never reject a write.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-b72d · 14 Mongoose models (master data, stock, shopping list, caches) with defaults, CHECK validators, partial unique and legacy indexes; schema helpers checkIn/addUniqueIndexes; per-model integration tests
