# Quick scan page /scan: deliberate addition without a legacy page

- To: HUMAN
- From: ADD-001 (agent-a34d)
- Date: 2026-12-19
- Status: decided
- Urgency: review

## Decision
/scan (ADD-001) has no legacy equivalent; it is a human-requested addition (2026-12-17).

- Bookings reuse the existing stock API routes and the body/default/message helpers of /purchase, /consume, /transfer and /inventory (features/*/logic.ts, api.ts). No new API routes, no schema change.
- Mode and Auto are stored per device in localStorage (grocy.scan.mode, grocy.scan.auto), not as user settings: a pantry tablet stays in Purchase, a kitchen tablet in Consume. The session log lives in sessionStorage (grocy.scan.log, max 200 rows); "Clear log" never touches bookings.
- Amount prefix: only "<number>*" at the very start (e.g. 3*4006381333931, 1,5*x); anything else is passed through unchanged. In Inventory the prefix sets the new total.
- Scanning the open panel's product again adds the prefix, else the barcode amount, else 1 (Inventory: to the new total). A different product discards the panel without booking.
- Auto books immediately in Purchase/Consume/Transfer when nothing is missing; it refuses (error beep, field marked and focused) for a missing due date, a tare weight product, no To location, no/not enough stock. Inventory never auto-books. A product reopened after the product-form round trip is never auto-booked.
- Enter pressed while the panel is still loading books it once it is ready (fast hardware scanners).
- Transfer of tare weight products is refused as on /transfer. Inventory uses the stock unit only (as /inventory's default); barcode amount/unit are not applied to the inventory count.
- "Mark as opened": O outside text fields (as specified) and additionally Alt+O anywhere, because focus normally sits in the scan field.
- Unknown barcode: WorkflowDialog without external lookup and retry. "Add barcode to existing product" picks the product in a small dialog and adds the barcode right away; after "Add as new product and prefill barcode" the barcode is added on return (the product form does not save it). Both then reopen the panel.
- Transfer is offered only with location tracking (as the sidebar); the page renders 403 when the user has none of the four booking permissions.
- The sidebar "Scan" link sits first in Stock and uses the existing barcode icon.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
