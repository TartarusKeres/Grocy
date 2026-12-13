# Consume page: query params, embedded, scan mode, small deviations

- To: HUMAN
- From: P5-09 (agent-4dd2)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- `?locationId=&stockId=` preselect location and stock entry for the prefilled product with or without `?embedded` (legacy only read them when embedded; our app has no iframe dialogs, see p4-07-product-card-links).
- `?embedded` hides the scan mode button and the product card and turns scan mode off; after a booking the page resets like the non-embedded page (no CloseLastModal). Hosts that need a dialog render the exported `ConsumeForm` and use `onBooked`.
- Specific stock entry select: split entries sharing a stock_id are listed once (unique select values); the max uses the entry amount in the selected unit (legacy used the raw stock amount until the unit changed).
- Required specific stock entry shows "You have to select a stock entry" (legacy only marked the select red).
- "There are no units available at this location" is shown as text under the amount instead of replacing the amount's invalid-feedback.
- Toast amounts are formatted with the user's decimal places (legacy printed the raw number in the consume toast).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
