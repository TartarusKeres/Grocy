# Recipe operations: transactions, errors and kept legacy quirks

- To: HUMAN
- From: P2-11 (agent-b126)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- consumeRecipe: consumption runs in one transaction (like legacy); producing the recipe's product runs afterwards in addProduct's own transaction, so a failed production keeps the consumption (legacy order). costs_per_serving is read after consuming (legacy: 0.94 vs 0.90 before for shadow -5 on edge). Returns the consume transaction id (legacy returns nothing).
- copyRecipe and addNotFulfilledProductsToShoppingList run in one transaction each (legacy ran separate statements). Userfields are not copied (ADR-011). picture_file_name is copied, the file is shared (legacy).
- "Recipe does not exist" is a NotFoundError (consume, copy, single fulfillment). addNotFulfilledProductsToShoppingList with an unknown recipe is a no-op, like legacy.
- Kept quirks of AddNotFulfilledProductsToShoppingList: the existing item is matched on ANY shopping list and new items go to list 1; only-check-single-unit positions with a conversion multiply by the factor but keep the purchase unit, and without one use the unrounded missing amount and the position's unit; positions are read once before writing (amount_on_shopping_list is not refreshed between positions of the same product).
- Amounts use round2 (toFixed) for PHP round(x, 2), like P2-09.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
