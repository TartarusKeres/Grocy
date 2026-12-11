# Inventory: legacy SQLite triggers -> hooks

> One file per trigger: `web/src/server/hooks/<table>/<trigger>.ts`, implementing the `TriggerHook` contract.
> **Fire order** = order in which SQLite fires triggers of the same table/timing/event (SQLite prepends newly created triggers, so the most recently created fires first; derived from `sqlite_master` rowid). The hook registry (P1-02) encodes this order. Verify with trigger-parity tests.
> Semantics to replicate (P1-04 implements): FOR EACH ROW, `recursive_triggers = OFF` (a trigger never re-fires itself, others do), `INSERT OR REPLACE` does not fire DELETE triggers, `RAISE(ABORT, msg)` aborts the statement and the message reaches the API as `error_message`.

| Table | Trigger | Timing | Event | Fire order | WHEN clause | RAISE | SQL lines | Final def. | Owner WP |
|---|---|---|---|---|---|---|---|---|---|
| `batteries` | `cascade_battery_removal` | AFTER | DELETE | 1/1 |  |  | 9 | `0183.sql` | [P2-14](../work-packages/P2-14-batteries.md) |
| `chores` | `cascade_chore_removal` | AFTER | DELETE | 1/1 |  |  | 9 | `0183.sql` | [P2-13](../work-packages/P2-13-chores.md) |
| `chores` | `default_start_date_when_empty_INS` | AFTER | INSERT | 1/1 |  |  | 7 | `0164.sql` | [P2-13](../work-packages/P2-13-chores.md) |
| `chores` | `default_start_date_when_empty_UPD` | AFTER | UPDATE | 1/1 |  |  | 7 | `0164.sql` | [P2-13](../work-packages/P2-13-chores.md) |
| `meal_plan` | `remove_internal_recipe` | AFTER | DELETE | 1/1 |  |  | 74 | `0139.sql` | [P2-12](../work-packages/P2-12-meal-plan.md) |
| `meal_plan` | `create_internal_recipe` | AFTER | INSERT | 1/1 |  |  | 102 | `0260.sql` | [P2-12](../work-packages/P2-12-meal-plan.md) |
| `meal_plan` | `update_internal_recipe` | AFTER | UPDATE | 1/1 |  |  | 109 | `0260.sql` | [P2-12](../work-packages/P2-12-meal-plan.md) |
| `meal_plan_sections` | `prevent_internal_meal_plan_section_removal` | BEFORE | DELETE | 1/1 |  | yes | 9 | `0254.sql` | [P2-12](../work-packages/P2-12-meal-plan.md) |
| `product_barcodes` | `prevent_adding_barcodes_for_not_existing_products` | AFTER | INSERT | 1/2 |  | yes | 8 | `0254.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `product_barcodes` | `default_qu_INS` | AFTER | INSERT | 2/2 |  |  | 7 | `0170.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `product_barcodes` | `default_qu_UPD` | AFTER | UPDATE | 1/1 |  |  | 7 | `0170.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `products_DELETE` | AFTER | DELETE | 1/2 |  |  | 6 | `0225.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `products` | `cascade_product_removal` | AFTER | DELETE | 2/2 |  |  | 32 | `0207.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `prevent_self_referenced_parent_product_INS` | AFTER | INSERT | 1/7 |  | yes | 10 | `0257.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `products_default_qu_conversions_INS` | AFTER | INSERT | 2/7 |  |  | 32 | `0255.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `products` | `products_INS` | AFTER | INSERT | 3/7 |  |  | 12 | `0225.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `products` | `default_qu_id_price` | AFTER | INSERT | 4/7 |  |  | 7 | `0219.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `default_qu_id_consume` | AFTER | INSERT | 5/7 |  |  | 7 | `0210.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `enforce_min_stock_amount_for_cumulated_childs_INS` | AFTER | INSERT | 6/7 |  |  | 20 | `0207.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `enforce_parent_product_id_null_when_empty_INS` | AFTER | INSERT | 7/7 |  |  | 7 | `0207.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `prevent_self_referenced_parent_product_UPD` | AFTER | UPDATE | 1/6 |  | yes | 9 | `0257.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `products_default_qu_conversions_UPD` | AFTER | UPDATE | 2/6 |  |  | 32 | `0255.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `products` | `products_UPD` | AFTER | UPDATE | 3/6 |  |  | 12 | `0225.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `products` | `cascade_change_qu_id_stock2` | AFTER | UPDATE | 4/6 | yes |  | 12 | `0214.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `enforce_min_stock_amount_for_cumulated_childs_UPD` | AFTER | UPDATE | 5/6 |  |  | 20 | `0207.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `enforce_parent_product_id_null_when_empty_UPD` | AFTER | UPDATE | 6/6 |  |  | 7 | `0207.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `cascade_change_qu_id_stock` | BEFORE | UPDATE | 1/2 | yes | yes | 49 | `0254.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products` | `enfore_product_nesting_level` | BEFORE | UPDATE | 2/2 |  | yes | 10 | `0254.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `quantity_unit_conversions` | `quantity_unit_conversions_DEL` | AFTER | DELETE | 1/1 |  |  | 20 | `0225.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `quantity_unit_conversions` | `quantity_unit_conversions_INS` | AFTER | INSERT | 1/1 |  |  | 20 | `0225.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `quantity_unit_conversions` | `quantity_unit_conversions_UPD` | AFTER | UPDATE | 1/1 |  |  | 23 | `0225.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `quantity_unit_conversions` | `qu_conversions_custom_constraint_INS` | BEFORE | INSERT | 1/1 |  | yes | 14 | `0254.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `quantity_unit_conversions` | `qu_conversions_custom_constraint_UPD` | BEFORE | UPDATE | 1/1 |  | yes | 17 | `0254.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `quantity_units` | `remove_conversions` | AFTER | DELETE | 1/1 |  |  | 6 | `0171.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `recipes` | `cascade_recipe_removal` | AFTER | DELETE | 1/2 |  |  | 12 | `0259.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes` | `remove_recipe_from_meal_plans` | AFTER | DELETE | 2/2 |  |  | 5 | `0089.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes` | `recipes_desired_servings_default` | AFTER | INSERT | 1/1 |  |  | 6 | `0237.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes_nestings` | `prevent_infinite_nested_recipes_INS` | BEFORE | INSERT | 1/2 |  | yes | 9 | `0254.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes_nestings` | `prevent_self_nested_recipes_INS` | BEFORE | INSERT | 2/2 |  | yes | 9 | `0254.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes_nestings` | `prevent_infinite_nested_recipes_UPD` | BEFORE | UPDATE | 1/2 |  | yes | 9 | `0254.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes_nestings` | `prevent_self_nested_recipes_UPD` | BEFORE | UPDATE | 2/2 |  | yes | 9 | `0254.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes_pos` | `recipes_pos_qu_id_default` | AFTER | INSERT | 1/1 |  | yes | 24 | `0254.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `shopping_list` | `shopping_list_defaults_INS` | AFTER | INSERT | 1/1 |  |  | 12 | `0250.sql` | [P2-09](../work-packages/P2-09-shopping-lists.md) |
| `shopping_list` | `shopping_list_defaults_UPD` | AFTER | UPDATE | 1/1 |  |  | 12 | `0250.sql` | [P2-09](../work-packages/P2-09-shopping-lists.md) |
| `shopping_lists` | `remove_items_from_deleted_shopping_list` | AFTER | DELETE | 1/1 |  |  | 4 | `0107.sql` | [P2-09](../work-packages/P2-09-shopping-lists.md) |
| `stock` | `prevent_adding_no_own_stock_products_to_stock` | AFTER | INSERT | 1/2 |  | yes | 9 | `0254.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock` | `set_products_default_location_if_empty_stock` | AFTER | INSERT | 2/2 |  |  | 7 | `0095.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock_log` | `stock_log_DEL` | AFTER | DELETE | 1/1 |  |  | 10 | `0226.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `stock_log` | `stock_log_INS` | AFTER | INSERT | 1/2 |  |  | 16 | `0226.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `stock_log` | `set_products_default_location_if_empty_stock_log` | AFTER | INSERT | 2/2 |  |  | 7 | `0157.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `stock_log` | `stock_log_UPD` | AFTER | UPDATE | 1/1 |  |  | 16 | `0226.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `stock_next_use` | `stock_next_use_DEL` | INSTEAD OF | DELETE | 1/1 |  |  | 5 | `0200.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock_next_use` | `stock_next_use_INS` | INSTEAD OF | INSERT | 1/1 |  |  | 9 | `0200.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock_next_use` | `stock_next_use_UPD` | INSTEAD OF | UPDATE | 1/1 |  |  | 16 | `0200.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `userfield_values` | `userfield_values_special_handling_INS` | AFTER | INSERT | 1/2 |  |  | 20 | `0196.sql` | [P2-02](../work-packages/P2-02-userfields-user-entities-user-objects.md) |
| `userfield_values` | `prevent_empty_userfields_INS` | AFTER | INSERT | 2/2 |  |  | 6 | `0178.sql` | [P2-02](../work-packages/P2-02-userfields-user-entities-user-objects.md) |
| `userfield_values` | `prevent_empty_userfields_UPD` | AFTER | UPDATE | 1/1 |  |  | 6 | `0178.sql` | [P2-02](../work-packages/P2-02-userfields-user-entities-user-objects.md) |
| `userfields` | `cascade_userfield_removal` | AFTER | DELETE | 1/1 |  |  | 6 | `0183.sql` | [P2-02](../work-packages/P2-02-userfields-user-entities-user-objects.md) |

INSTEAD OF triggers on the view `stock_next_use` exist because legacy PHP code writes through that view. In TypeScript, services write `stock` directly; P2-05 decides whether the three hooks are needed and documents it.
