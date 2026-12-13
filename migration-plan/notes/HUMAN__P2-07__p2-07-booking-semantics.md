# Stock bookings I: ids, transactions, inventory decrease, float compaction

- To: HUMAN
- From: P2-07 (agent-0803)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Ids: `createUniqid(clock)` ports `uniqid()` (8+5 hex digits of seconds/microseconds) but is strictly increasing per process instead of busy-waiting (clock has ms resolution and is frozen in tests). Services take an optional `{ newId }` so tests use deterministic ids.
- Each booking runs in one `withTransaction` (legacy AddProduct/EditStockEntry were not transactional; CompactStockEntries opened one per split). A failure now leaves no partial rows.
- Compaction writes `total_amount` rounded to 14 significant digits (`phpFloat`), as legacy interpolated the PHP float into SQL.
- Label printing is dropped (ADR-011): `stockLabelType` only controls one entry vs one entry per whole unit (x-prefixed stock ids). Userfields are dropped.
- InventoryProduct below the current amount needs ConsumeProduct (P2-08): until P2-08 wires it, the decrease throws NotImplementedError(P2-08); callers/tests can inject `options.consume`.
- Auto add to shopping list below min stock: legacy does it only in ConsumeProduct/OpenProduct (P2-08) and generic product edits, never in the P2-07 operations, so nothing here.
- EditStockEntry's stock-edit-new row takes purchased_date, opened_date and note from the updated row (LessQL Row::update), verified on the oracle.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
