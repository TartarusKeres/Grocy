# Recipes API: error mapping and two deviations

- To: HUMAN
- From: P3-08 (agent-dca5)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Checked against the live oracle (edge, 2026-12-13).

- Path ids: consume, copy and the single fulfillment parse `recipeId` with `requirePathId` (P3-04 helper); a non-numeric id answers 400 "Recipe does not exist", like legacy (which answers the same message for `abc`). Service errors go through `asGenericError` (400 `{error_message}`), like the legacy try/catch.
- add-not-fulfilled-products-to-shoppinglist: an unknown or non-numeric recipe id is a no-op 204 (legacy too). A missing, null ('' after sanitising) or false `excludedProductIds` excludes nothing (legacy `== null`). Deviation: a non-array value answers 400 "excludedProductIds must be an array"; legacy crashes with 500 (in_array TypeError).
- GET /recipes/fulfillment query filters: deviation. Legacy runs `query[]` as SQL on `recipes_resolved`, whose computed columns have no affinity, so the text query value never equals a number: `need_fulfilled=1` and `missing_products_count=1` return [], `need_fulfilled<1` returns every row. We filter with the view's column types (`filterRows`, P3-04), so numeric filters work. Order, limit/offset and "Invalid sort order" match legacy.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
