# New ingredient takes the product's not_check_stock_fulfillment_for_recipes

- To: HUMAN
- From: P5-14 (agent-3b4d)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
recipeposform.js intends to prefill "Disable stock fulfillment checking for this ingredient" from the product's not_check_stock_fulfillment_for_recipes in create mode, but tests Grocy.Mode == "create" (Grocy.Mode is the app mode, so it never runs). The product form's hint says the flag "will be used as the default setting when adding this product as a recipe ingredient", so the new form applies it when a product is chosen in create mode. Edit mode matches legacy (checked when the ingredient or the product has it).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
