# P2-07 · Stock bookings I: purchase/add, inventory, edit entry, compact

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-06](P2-06-stock-history-prices-journals-caches.md) |
| Unblocks | [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The booking operations that create stock.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Userfields are dropped: ignore all userfield handling (no dependency on P2-02).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/stock/bookings/common/**`
- `web/src/server/services/stock/bookings/add/**`
- `web/src/server/services/stock/bookings/inventory/**`
- `web/src/server/services/stock/bookings/edit/**`
- `web/src/server/services/stock/bookings/compact/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-07
- `services/StockService.php (AddProduct, InventoryProduct, EditStockEntry, CompactStockEntries, private helpers)`

## Tasks

- [x] `addProduct` (all parameters incl. `addExactAmount`, tare weight handling, price per unit vs total, stock label types, transaction/correlation ids, self-production), `inventoryProduct`, `editStockEntry` (writes stock-edit-old/new log rows), `compactStockEntries`.
- [x] Shared booking helpers in `bookings/common` (transaction id generation, stock_id generation, log row builder, location defaults) - P2-08 consumes them read-only.
- [x] Auto add to shopping list when below min stock (user setting) where legacy does it.

## Out of scope

- Consume/open/transfer/undo (P2-08)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Service-level tests for every legacy exception message (e.g. "Product does not exist or is inactive").

## Notes & pitfalls

- Contract tests in P3-05 are the final judge; write integration tests here that mirror legacy edge cases.

## Handoff notes

**What exists** (`web/src/server/services/stock/bookings/`, each folder has an `index.ts` barrel)
- `add`: `addProduct(ctx, productId, { amount, bestBeforeDate?, transactionType? = purchase, purchasedDate?, price?, locationId?, shoppingLocationId?, transactionId?, stockLabelType?, addExactAmount?, note? }, { newId? })` → transaction id. Port of StockService::AddProduct: tare weight (gross amount, `addExactAmount`), default due date (product days, -1 = 2999-12-31, freezer + `default_best_before_days_after_freezing` when STOCK_PRODUCT_FREEZING), label type 2 = one entry per whole unit with `x` stock ids, valid types purchase / inventory-correction / self-production, compacts afterwards.
- `inventory`: `inventoryProduct(ctx, productId, { newAmount, bestBeforeDate?, locationId?, price?, shoppingLocationId?, purchasedDate?, stockLabelType?, note? }, { newId?, consume? })`. Defaults: last price, last store, today. More → addProduct(inventory-correction); less → consume (see Gaps).
- `edit`: `editStockEntry(ctx, stockRowId, { amount, bestBeforeDate, locationId, shoppingLocationId, price, open, purchasedDate, note? }, { newId? })` → transaction id; stock-edit-old/new rows share correlation + transaction id; open sets opened_date today if empty, close clears it.
- `compact`: `compactStockEntries(ctx, productId | null)` from `stock_splits` (P2-05 `computeStockSplits`).
- `common`: `TRANSACTION_TYPE`, `STOCK_LABEL_TYPE`, `NEVER_DUE_DATE`, `createUniqid(clock)` / `bookingIds(ctx, options)` (uniqid), `sequentialIds()` (tests), `stockLogRow`, `stockRow` (only given keys, explicit null kept), `productExists`, `locationExists`, `bookingUserId(ctx)` (401 without user), `addDays`, `isLooseNull` (PHP `== null`), `phpFloat` (14 digits). `common/testing.ts` (tests only): `legacyBooking`, `legacyCompact`, `sqlInsert`, `BOOKING_TABLES`, `FIXTURE_TODAY`.
- Every operation runs in one `withTransaction`; all writes go through the repository, so stock/stock_log hooks and caches fire.

**Tests**: legacy parity via `expectTriggerParity` with the PHP statements replayed on the oracle (`legacyBooking` + `legacyCompact`) for purchase, compaction into an existing entry, label per unit, tare weight, inventory increase (defaults, tare), edits (open, close, merge), compaction (one/all products, x ids skipped). Every legacy exception message has a test. EditStockEntry's new log row was checked against the live oracle.

**Decision**: `p2-07-booking-semantics` (monotonic uniqid, one transaction per booking, phpFloat compaction, labels dropped, inventory decrease gap, no auto shopping list in these operations).

**Gaps**
- Inventory decrease needs P2-08's consumeProduct: throws NotImplementedError(P2-08) unless `options.consume` is injected. Note `wire-inventory-consume` sent to P2-08; the file carries a `Not implemented (WP P2-08)` marker.

**Tips for dependants**
- P2-08: reuse `common` read-only; call `compactStockEntries` where legacy does. Tests: pass `{ newId: sequentialIds() }` and mirror ids `id0001…` on the oracle side.
- P3 API routes: the controller defaults (purchased_date today, transaction_type purchase, numeric filtering of price/location ids, `'An amount is required'`) stay in the route; services return the transaction id for `StockTransactions`. Map NotFoundError/ValidationError/GrocyError to 400 like GenericErrorResponse.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-0803 · Ported AddProduct, InventoryProduct, EditStockEntry, CompactStockEntries with shared booking helpers; legacy-parity tests; inventory decrease waits on P2-08 consumeProduct
