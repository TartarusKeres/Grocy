# Stock overview pages: server-side statistics, full refresh after bookings, plain links instead of embedded dialogs

- To: HUMAN
- From: P5-07 (agent-3d48)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Context: legacy stock overview / stock entries render rows in Blade, then compute the header statistics and status messages in the browser (GET stock, GET stock/volatile) and patch single rows after a booking (RefreshProductRow); most menu entries open `?embedded` iframe dialogs.

Decision:
- Statistics ("N Products, $X total value") and status counts are computed server side in the loader with the same services the API routes use (getCurrentStock, getDueProducts(days,true), getDueProducts(-1), getExpiredProducts, getMissingProducts), filtered by hide_on_stock_overview like the view JS. Same numbers, no extra round trips.
- After consume/open/undo the page calls router.refresh() (whole table reloaded) instead of patching one row; a row that drops out of the view (no stock, not below min) disappears, as legacy fades it out.
- Menu entries that legacy opens as embedded dialogs (purchase, consume, transfer, inventory, add to shopping list, stock entries, stock journal, journal summary) are plain links (same as P4-07/P5-11). The product card is a dialog (ProductCardDialog).
- The stock entry edit form is a page (legacy: dialog only). Stock entries links to `/stockentry/<id>?returnto=<list url>`; saving toasts "Stock entry successfully updated" with Undo (undoes the edit transaction; legacy passed an undefined id) and navigates back to returnto.
- Stock entries' product filter is a select of active products (prefilled from ?product=), not the product picker with barcode workflows.
- Stock settings preset selects show the legacy empty option (value -1) as "None".
- Error toasts show the API error_message (legacy only logged to the console).
- Dropped (ADR-011): userfield columns, label printing, "Open stock entry label in new window", product picture column (extension point comment for P2-18).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
