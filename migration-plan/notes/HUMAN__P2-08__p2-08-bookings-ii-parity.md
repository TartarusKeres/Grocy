# Stock bookings II: parity choices

- To: HUMAN
- From: P2-08 (agent-514d)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Each of consumeProduct, openProduct, transferProduct, undoBooking, undoTransaction runs in one withTransaction (legacy runs them without a DB transaction, so a failure mid-loop left partial writes). Nested calls (open → transfer, inventory → consume) join it.
- Computed amounts are written through phpFloat (14 significant digits): LessQL quotes floats with strval(), e.g. 0.3 - 0.1 is stored as 0.2.
- Entries are updated/deleted through the stock_next_use INSTEAD OF view, like legacy (`$stockEntry->update/delete`).
- Label reprint webhooks on open/transfer are dropped (ADR-011 label printing).
- `treat_opened_as_out_of_stock` has no effect in the legacy booking services (only in the stock views), so none here.
- Kept legacy quirks: consuming a parent with substitution checks only the parent's own stock amount; undoing a transfer_from whose source entry is gone re-creates it without location_id/open; undo of transfer_to/transfer_from takes the first entry (lowest id) with that stock_id at the location (checked on the live oracle); hasSubsequentBookings only counts later bookings with a correlation id; open/transfer have no amount <= 0 check; undo of product-opened updates the first entry with the same stock_id, amount and purchased_date (LessQL limit(1)), nothing when purchased_date is NULL.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
