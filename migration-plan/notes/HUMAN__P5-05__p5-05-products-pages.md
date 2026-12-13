# Products list and barcode form: page behaviour

- To: HUMAN
- From: P5-05 (agent-9a35)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Products list: Status and "Show disabled" reload the page with `?filter=` / `?include_disabled` (server filter, like legacy); Search and Product group filter client side. An unknown `?filter=` value shows "All" (legacy: empty select) and filters nothing, like legacy. "Clear filter" also drops `filter`, `include_disabled` and `product-group` from the URL.
- Product name cell is the product card extension point (P4-07, in progress): plain name plus picture icon until the card exists.
- Merge dialog validation message "A product is required" (legacy only marked the select invalid).
- Barcode form is a page (decision p5-06-subforms-as-pages): Save and Cancel go to `?returnto=`, else `/product/<product>`, else `/products`. Without `?product=`, the edit mode uses the barcode's own product (legacy showed an empty product name and no units).
- Barcode amount is saved as typed (`amount = display_amount`, in the selected unit), like legacy; the amount is required (legacy numberpicker default), the unit optional. Without price tracking `shopping_location_id` is 1, like legacy.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
