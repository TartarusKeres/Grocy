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

- [ ] One model per table, field names and order identical to the final SQLite schema; SQLite type affinity -> Mongoose type (INTEGER/REAL -> Number, TEXT/DATE/DATETIME -> String, booleans stay numeric 0/1).
- [ ] Defaults identical to SQLite `DEFAULT` clauses; `NOT NULL` -> required; `UNIQUE` (incl. composite and `COLLATE NOCASE`) -> unique indexes (case-insensitive via collation); `CHECK` constraints -> validators producing the same error text where the legacy API surfaces it.
- [ ] Indexes equivalent to legacy `CREATE INDEX` statements.
- [ ] Unit tests per model: defaults, required, uniqueness.

## Out of scope

- Triggers/hooks (Phase 2)
- Cache maintenance logic (P2-03, P2-06)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every table in this list maps 1:1 (checked by a test comparing model paths against `reference/legacy-schema.sql` columns).

## Notes & pitfalls

- Columns that SQLite would silently accept with a wrong type (e.g. text in INTEGER) will be rejected by Mongoose casting; this divergence is accepted (ADR-002).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
