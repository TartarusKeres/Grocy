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

- [ ] `consumeProduct` (spoiled, recipe id, specific stock entry, location, sub-product substitution, exact amount, tare weight, `treat_opened_as_out_of_stock`, auto shopping list add), `openProduct` (incl. `default_best_before_days_after_open`, freezing rules via location `is_freezer`), `transferProduct` (freezer/thaw due date rules), `undoBooking` (incl. correlated bookings), `undoTransaction`.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every legacy exception message reproduced.

## Notes & pitfalls

- Need a change in `bookings/common`? Write a note to P2-07 (or a FIX WP if P2-07 is done).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
