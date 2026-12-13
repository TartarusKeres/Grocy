# P2-08 · Stock bookings II: consume, open, transfer, undo

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-09](P2-09-shopping-lists.md) |
| Unblocks | [P2-11](P2-11-recipes-operations.md), [P2-13](P2-13-chores.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The booking operations that remove or move stock, and their undo.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/stock/bookings/consume/**`
- `web/src/server/services/stock/bookings/open/**`
- `web/src/server/services/stock/bookings/transfer/**`
- `web/src/server/services/stock/bookings/undo/**`
- `web/src/server/services/stock/bookings/inventory/service.ts` (adopted from P2-07: wire consumeProduct into inventoryProduct (note wire-inventory-consume from P2-07))
- `web/src/server/services/stock/bookings/inventory/service.int.test.ts` (adopted from P2-07: wire consumeProduct into inventoryProduct (note wire-inventory-consume from P2-07))
- `web/src/server/services/stock/bookings/inventory/index.ts` (adopted from P2-07: drop InventoryConsume export (note wire-inventory-consume))

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-08
- `services/StockService.php (ConsumeProduct, OpenProduct, TransferProduct, UndoBooking, UndoTransaction)`

## Tasks

- [x] `consumeProduct` (spoiled, recipe id, specific stock entry, location, sub-product substitution, exact amount, tare weight, `treat_opened_as_out_of_stock`, auto shopping list add), `openProduct` (incl. `default_best_before_days_after_open`, freezing rules via location `is_freezer`), `transferProduct` (freezer/thaw due date rules), `undoBooking` (incl. correlated bookings), `undoTransaction`.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every legacy exception message reproduced.

## Notes & pitfalls

- Need a change in `bookings/common`? Write a note to P2-07 (or a FIX WP if P2-07 is done).

## Handoff notes

**What exists** (`web/src/server/services/stock/bookings/`, barrels per folder)
- `consume`: `consumeProduct(ctx, productId, { amount, spoiled?, transactionType? = consume, specificStockEntryId? = "default", recipeId?, locationId?, transactionId?, allowSubproductSubstitution?, consumeExactAmount? }, { newId? })` → transaction id. Port of ConsumeProduct: stock_next_use order, tare weight (gross amount; `consumeExactAmount` = net), sub-product QU conversion, valid types consume / inventory-correction, auto shopping list add (user setting).
- `open`: `openProduct(ctx, productId, { amount, locationId?, specificStockEntryId?, transactionId?, allowSubproductSubstitution? }, { newId? })`. Due date = today + `default_best_before_days_after_open`, never later than the original; split leaves the rest unopened under a new stock_id; `move_on_open` transfers the opened part to `default_consume_location_id`; auto shopping list add.
- `transfer`: `transferProduct(ctx, productId, { amount, locationIdFrom, locationIdTo, specificStockEntryId?, transactionId? }, { newId? })`. transfer_from/transfer_to pair per entry with one correlation id; freezer/thaw due dates when STOCK_PRODUCT_FREEZING.
- `undo`: `undoBooking(ctx, bookingId, skipCorrelatedBookings = false)` (correlated bookings newest first), `undoTransaction(ctx, transactionId)`.
- `consume/shared.ts`: `StockEntry`, `stockEntries` (GetProductStockEntries + specific stock_id filter), `stockAmountSum`, `subProductFactor`, `autoAddMissingProducts`, `DEFAULT_STOCK_ENTRY`.
- `consume/testing.ts` (tests only): `legacyConsumeEntry`, `legacyOpenEntry`, `legacyTransferEntry` replay one legacy loop round on the oracle.
- Adopted from P2-07: `inventory/service.ts` (+ test, index): the decrease now calls consumeProduct (note wire-inventory-consume resolved; `consume` option removed).

**Tests**: oracle parity for consume (order, split, location, spoiled/recipe, specific entry, tare, exact amount, substitution), open (split, whole, move on open), transfer (freeze, thaw, several entries), undo (consume, transfer pair, split transfer, open); behaviour tests for every legacy exception message, purchase/stock-edit undo, auto shopping list add. Beer open + move on open and split-transfer undo were also checked against the live oracle.

**Decisions**: `p2-08-bookings-ii-parity` (atomic transactions, phpFloat amounts, writes via stock_next_use, label reprint dropped, kept legacy quirks).

**Errors**: NotFoundError for "does not exist" messages, ValidationError for amount/tare/open rules, GrocyError otherwise (all with the legacy text).

**Tips for dependants**
- API routes (P3): `/stock/products/{id}/consume|open|transfer`, `/stock/bookings/{id}/undo`, `/stock/transactions/{id}/undo` map 1:1 to these functions; by-barcode variants resolve the product first. Return value is the transaction id (legacy returns the transaction's stock_log rows).
- Recipes (consume recipe) and chores: call consumeProduct with `allowSubproductSubstitution: true` and the shared `transactionId`; it joins the caller's transaction.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-514d · consume/open/transfer/undo bookings with oracle parity; inventory decrease wired to consumeProduct
