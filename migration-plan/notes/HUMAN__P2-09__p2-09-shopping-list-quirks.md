# Shopping list service keeps legacy quirks; /objects auto-add rolls back with the write

- To: HUMAN
- From: P2-09 (agent-3722)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Kept from legacy StockService (verified on the edge oracle): AddMissingProducts and RemoveProduct look up the product on ANY list (first row by id); AddMissing moves a raised item to the target list; AddProduct overwrites the note (NULL when none given); overdue = GetDueProducts(-1) (best before <= yesterday); add-expired/overdue skip products already on any list.
- Controller body rules ported literally: list_id/product_id/product_amount need !empty && is_numeric (else default / "No product id was supplied"); done_only follows FILTER_VALIDATE_BOOLEAN.
- RemoveProduct threshold = floatval('0.' . zeros . '1') from stock_decimal_places_amounts (minimumAmount()).
- Thermal printing strings dropped (ADR-011).
- Deviation: /api/objects products auto-add (shopping_list_auto_add_below_min_stock_amount) runs inside the write's transaction, so an invalid list id rolls back the product write too (legacy kept the product and still answered 400).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
