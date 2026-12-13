# Stock read API: invalid ids, unknown location, missing open

- To: HUMAN
- From: P3-04 (agent-cb8f)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy passes path ids straight to services typed `int` (non-numeric id = uncaught 500 TypeError) or into SQL (no match). The new routes parse ids as integers (`pathId` in `web/src/server/services/stock/api.ts`):
- products/{id}, /price-history, /entries, /locations: a non-integer id answers 400 "Product does not exist or is inactive" (legacy 500). Unknown integer ids keep legacy behaviour (400 for details/price history, [] for entries/locations).
- locations/{id}/entries: an unknown or inactive location answers 400 "Location does not exist" (legacy: uncaught exception, 500 with the same message).
- entry/{id} GET: non-integer = null like legacy. PUT: non-integer id = 400 "Stock does not exist"; non-numeric amount = 400 "An amount is required" (legacy 500 TypeError); a missing `open` counts as false and a missing `purchased_date` as null (legacy 500 TypeError from BoolToInt(null)).
- bookings/{id}: non-integer = 400 "Stock booking does not exist" like legacy.
`FilteredApiResponse` (query[]/order/limit/offset) runs in memory on the service rows with the affinity of the source view/table (stock_next_use, stock_current_locations, stock). Read outputs were checked field by field against the live oracle (edge) for all 10 GET shapes: identical.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
