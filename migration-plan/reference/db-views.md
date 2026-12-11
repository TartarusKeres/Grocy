# Inventory: legacy SQL views -> read models

> One file per view: `web/src/server/readmodels/<view>.ts`, implementing the `ReadModel` contract, returning the **same columns** in the same order.
> Ground truth: SQL in [legacy-schema.sql](legacy-schema.sql) + snapshots `oracle/fixtures/<fixture>/views/<view>.json` (P0-02).
> Parity test helper: `expectReadModelParity()` (P1-12).

| View | SQL lines | Recursive | Uses now / user setting | Exposed in `/api/objects` | Depends on | Final def. | Owner WP |
|---|---|---|---|---|---|---|---|
| `batteries_current` | 16 |  |  |  | `batteries`, `battery_charge_cycles` | `0172.sql` | [P2-14](../work-packages/P2-14-batteries.md) |
| `chores_assigned_users_resolved` | 9 |  |  |  | `chores`, `users` | `0124.sql` | [P2-13](../work-packages/P2-13-chores.md) |
| `chores_current` | 79 |  | now |  | `chores`, `chores_execution_average_frequency`, `chores_log` | `0185.sql` | [P2-13](../work-packages/P2-13-chores.md) |
| `chores_execution_average_frequency` | 8 |  |  |  | `chores_execution_timeline` | `0167.sql` | [P2-13](../work-packages/P2-13-chores.md) |
| `chores_execution_timeline` | 10 |  |  |  | `chores_log` | `0167.sql` | [P2-13](../work-packages/P2-13-chores.md) |
| `chores_execution_users_statistics` | 11 |  |  |  | `chores`, `chores_assigned_users_resolved`, `chores_log` | `0083.sql` | [P2-13](../work-packages/P2-13-chores.md) |
| `meal_plan_internal_recipe_relation` | 26 |  |  |  | `meal_plan`, `recipes` | `0217.sql` | [P2-12](../work-packages/P2-12-meal-plan.md) |
| `permission_tree` | 12 | yes |  |  | `perm`, `permission_hierarchy` | `0110.sql` | [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) |
| `product_barcodes_comma_separated` | 11 |  |  |  | `product_barcodes`, `products` | `0123.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `product_barcodes_view` | 26 |  |  | yes | `product_barcodes`, `products` | `0238.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `product_qu_relations` | 45 |  |  |  | `products`, `quantity_unit_conversions`, `quantity_units_resolved` | `0126.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `products_average_price` | 20 |  |  | yes | `stock_edited_entries`, `stock_log` | `0230.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `products_current_price` | 26 |  |  |  | `cache__products_last_purchased`, `products`, `stock_next_use` | `0226.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `products_current_substitutions` | 38 |  |  |  | `products_resolved`, `products_view`, `stock_current`, `stock_next_use` | `0200.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `products_last_purchased` | 49 |  |  | yes | `by`, `products_price_history`, `stock_edited_entries`, `stock_log` | `0236.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `products_price_history` | 23 |  |  |  | `stock_edited_entries`, `stock_log` | `0239.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `products_resolved` | 12 |  |  |  | `products` | `0106.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products_view` | 24 |  |  |  | `cache__quantity_unit_conversions_resolved`, `product_barcodes_comma_separated`, `products` | `0261.sql` | [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| `products_volatile_status` | 21 |  | now, grocy_user_setting |  | `products`, `stock_current`, `stock_missing_products` | `0177.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `quantity_unit_conversions_resolved` | 215 | yes |  | yes | `closure_final`, `default_closure`, `default_closure_distinct`, `default_conversions`, `product`, `product_closure`, `product_closure_distinct`, `product_conversions`, `product_reachable`, `product_reachable_distinct`, `products`, `quantity_unit_conversions`, `quantity_units`, `the` | `0232.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `quantity_units_resolved` | 13 |  |  |  | `quantity_unit_conversions`, `quantity_units` | `0126.sql` | [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| `recipes_missing_product_counts` | 8 |  |  |  | `recipes_pos_resolved` | `0158.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes_nestings_resolved` | 25 | yes |  |  | `r1`, `recipes`, `recipes_nestings` | `0243.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes_pos_resolved` | 137 |  |  | yes | `cache__quantity_unit_conversions_resolved`, `product_groups`, `products`, `products_current_price`, `products_current_substitutions`, `products_volatile_status`, `recipes`, `recipes_nestings_resolved`, `recipes_pos`, `shopping_list`, `stock_current` | `0258.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `recipes_resolved` | 20 |  |  |  | `recipes`, `recipes_missing_product_counts`, `recipes_pos_resolved` | `0247.sql` | [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| `shopping_lists_view` | 6 |  |  |  | `shopping_list`, `shopping_lists` | `0235.sql` | [P2-09](../work-packages/P2-09-shopping-lists.md) |
| `stock_average_product_shelf_life` | 19 |  |  |  | `products`, `stock_edited_entries`, `stock_log` | `0194.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `stock_current` | 50 |  |  |  | `cache__quantity_unit_conversions_resolved`, `products`, `products_resolved`, `stock` | `0233.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock_current_location_content` | 14 |  |  |  | `products`, `stock` | `0103.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock_current_locations` | 13 |  |  | yes | `locations`, `stock` | `0099.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock_edited_entries` | 39 |  |  |  | `stock_log` | `0230.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `stock_missing_products` | 63 |  |  |  | `products`, `products_resolved`, `products_view`, `stock_current` | `0215.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock_next_use` | 20 |  |  |  | `products`, `stock`, `that` | `0200.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `stock_splits` | 28 |  |  |  | `stock`, `userfield_values`, `userfields` | `0178.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `tasks_current` | 5 |  |  |  | `tasks` | `0036.sql` | [P2-15](../work-packages/P2-15-tasks-equipment.md) |
| `uihelper_product_details` | 64 |  |  |  | `cache__products_average_price`, `cache__products_last_purchased`, `cache__quantity_unit_conversions_resolved`, `products`, `products_current_price`, `stock`, `stock_average_product_shelf_life`, `stock_log` | `0234.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `uihelper_shopping_list` | 31 |  |  | yes | `cache__products_last_purchased`, `cache__quantity_unit_conversions_resolved`, `product_barcodes_comma_separated`, `product_groups`, `products`, `quantity_units`, `shopping_list`, `shopping_locations` | `0251.sql` | [P2-09](../work-packages/P2-09-shopping-lists.md) |
| `uihelper_stock_current_overview` | 91 |  |  |  | `cache__products_average_price`, `cache__products_last_purchased`, `locations`, `product_barcodes_comma_separated`, `product_groups`, `products`, `products_view`, `quantity_units`, `shopping_list`, `shopping_locations`, `stock_current`, `stock_missing_products` | `0252.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `uihelper_stock_entries` | 7 |  |  |  | `products_view`, `stock` | `0219.sql` | [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| `uihelper_stock_journal` | 29 |  |  |  | `locations`, `products`, `quantity_units`, `stock_log`, `users_dto` | `0178.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `uihelper_stock_journal_summary` | 20 |  |  |  | `products`, `quantity_units`, `stock_log`, `users_dto` | `0114.sql` | [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| `uihelper_user_permissions` | 15 |  |  |  | `user_permissions_resolved`, `users` | `0110.sql` | [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) |
| `user_permissions_resolved` | 8 |  |  |  | `permission_tree`, `user_permissions` | `0110.sql` | [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) |
| `userfield_values_resolved` | 35 |  |  |  | `userfield_values`, `userfields` | `0112.sql` | [P2-02](../work-packages/P2-02-userfields-user-entities-user-objects.md) |
| `users_dto` | 17 |  |  |  | `users` | `0125.sql` | [P2-01](../work-packages/P2-01-users-user-settings-permission-administration.md) |

"Depends on" is a rough regex extraction (CTE names appear too). Read the SQL.

Views that only exist to be exposed through `/api/objects/<view>` must also support the generic filter syntax; use the in-memory executor from P1-07 unless the model is a straight `$match` pipeline.
