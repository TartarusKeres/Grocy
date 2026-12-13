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

- [ ] `addProduct` (all parameters incl. `addExactAmount`, tare weight handling, price per unit vs total, stock label types, transaction/correlation ids, self-production), `inventoryProduct`, `editStockEntry` (writes stock-edit-old/new log rows), `compactStockEntries`.
- [ ] Shared booking helpers in `bookings/common` (transaction id generation, stock_id generation, log row builder, location defaults) - P2-08 consumes them read-only.
- [ ] Auto add to shopping list when below min stock (user setting) where legacy does it.

## Out of scope

- Consume/open/transfer/undo (P2-08)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Service-level tests for every legacy exception message (e.g. "Product does not exist or is inactive").

## Notes & pitfalls

- Contract tests in P3-05 are the final judge; write integration tests here that mirror legacy edge cases.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
