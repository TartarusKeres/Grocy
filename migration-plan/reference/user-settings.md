# Inventory: user settings

> Stored per user in `user_settings` (key/value strings). Defaults from `DefaultUserSetting()` in `config-dist.php` (P1-03 exports them, P2-01 serves them).

## Defaults defined in config-dist.php

| Key | Default | Comment | Consumers |
|---|---|---|---|
| `night_mode` | `'follow-system'` | "on" = Night mode is always on ; "off" = Night mode is always off / "follow-system" = System preferred color schema is used | P1-13 |
| `auto_night_mode_enabled` | `false` | If night mode is enabled automatically when inside a given time range (see the two settings below) | P1-13 |
| `auto_night_mode_time_range_from` | `'20:00'` | Format HH:mm | P1-13 |
| `auto_night_mode_time_range_to` | `'07:00'` | Format HH:mm | P1-13 |
| `auto_night_mode_time_range_goes_over_midnight` | `true` | If the time range above goes over midnight | P1-13 |
| `night_mode_enabled_internal` | `false` | Internal setting if night mode is actually enabled (based on the other settings) | P1-13 |
| `auto_reload_on_db_change` | `false` | If the page should be automatically reloaded when there was an external change | P6-01 |
| `show_clock_in_header` | `false` | Show a clock in the header next to the logo or not | P6-01 |
| `keep_screen_on` | `false` | If the screen should always be kept on | P6-01 |
| `keep_screen_on_when_fullscreen_card` | `false` | If the screen should be kept on when a "fullscreen-card" is displayed | P6-01 |
| `product_presets_location_id` | `-1` | Default location id for new products (-1 means no location is preset) | P5-06, P2-17 |
| `product_presets_product_group_id` | `-1` | Default product group id for new products (-1 means no product group is preset) | P5-06, P2-17 |
| `product_presets_qu_id` | `-1` | Default quantity unit id for new products (-1 means no quantity unit is preset) | P5-06, P2-17 |
| `product_presets_default_due_days` | `0` | Default due days for new products (-1 means that the product will be never overdue) | P5-06, P2-17 |
| `product_presets_treat_opened_as_out_of_stock` | `true` | Default "Treat opened as out of stock" option for new products | P5-06, P2-17 |
| `product_presets_default_stock_label_type` | `0` | "Default stock entry label" option for new products (0 = No label, 1 = Single Label, 2 = Label per unit) | P5-06, P2-17 |
| `stock_decimal_places_amounts` | `4` | Default decimal places allowed for amounts | P4-02, P1-10 |
| `stock_decimal_places_prices_input` | `2` | Default decimal places allowed for prices (input) | P4-02, P1-10 |
| `stock_decimal_places_prices_display` | `2` | Default decimal places allowed for prices (display) | P4-02, P1-10 |
| `stock_auto_decimal_separator_prices` | `false` | If the decimal separator should be set automatically for amount inputs | P4-02 |
| `stock_due_soon_days` | `5` | The "expiring soon" days | P2-05, P5-07 |
| `stock_default_purchase_amount` | `0` | The default amount prefilled on the purchase page | P5-08 |
| `stock_default_consume_amount` | `1` | The default amount prefilled on the consume page | P5-09 |
| `stock_default_consume_amount_use_quick_consume_amount` | `false` | If the products quick consume amount should be prefilled on the consume page | P5-09 |
| `scan_mode_consume_enabled` | `false` | If scan mode on the consume page is enabled | P5-09 |
| `scan_mode_purchase_enabled` | `false` | If scan mode on the purchase page is enabled | P5-08 |
| `show_icon_on_stock_overview_page_when_product_is_on_shopping_list` | `true` | When enabled, an icon is shown on the stock overview page (next to the product name) when the prodcut is currently on a shopping list | P5-07 |
| `stock_overview_show_all_out_of_stock_products` | `false` | By default the stock overview page lists all products which are currently in stock or below their min. stock amount - when this is enabled, all (active) products are always shown | P5-07 |
| `show_purchased_date_on_purchase` | `false` | Whether the purchased date should be editable on purchase (defaults to today otherwise) | P5-08 |
| `show_warning_on_purchase_when_due_date_is_earlier_than_next` | `true` | Show a warning on purchase when the due date of the purchased product is earlier than the next due date in stock | P5-08 |
| `shopping_list_to_stock_workflow_auto_submit_when_prefilled` | `false` | Automatically do the booking using the last price and the amount of the shopping list item, if the product has "Default due days" set | P5-12 |
| `shopping_list_show_calendar` | `false` | When enabled, a small (month view) calendar will be shown on the shopping list page | P5-12 |
| `shopping_list_round_up` | `false` | When enabled, all quantity amounts on the shopping list are always displayed rounded up to the nearest whole number | P5-12 |
| `shopping_list_auto_add_below_min_stock_amount` | `false` | If products should be automatically added to the shopping list when they are below their min. stock amount | P2-07, P2-08, P3-02 |
| `shopping_list_auto_add_below_min_stock_amount_list_id` | `1` | When the above setting is enabled, the id of the shopping list to which the products will be added | P2-07, P2-08, P3-02 |
| `shopping_list_print_show_header` | `true` | Default for the shopping list print option "Show header" | P5-12 |
| `shopping_list_print_group_by_product_group` | `true` | Default for the shopping list print option "Group by product group" | P5-12 |
| `shopping_list_print_layout_type` | `'table'` | Default for the shopping list print option "Layout type" (table or list) | P5-12 |
| `recipe_ingredients_group_by_product_group` | `false` | Group recipe ingredients by their product group | P5-13 |
| `recipes_show_list_side_by_side` | `true` | If the recipe should be displayed next to recipe list on the recipes page | P5-13 |
| `recipes_show_ingredient_checkbox` | `false` | When enabled, a little checkbox will be shown next to each ingredient to mark it as done | P5-13 |
| `chores_due_soon_days` | `5` | The "due soon" days | P2-13, P5-16 |
| `chores_overview_swap_tracking_buttons` | `false` | When enabled, the "Track next chore schedule" and "Track chore execution now" buttons/menu items are swapped | P2-13, P5-16 |
| `batteries_due_soon_days` | `5` | The "due soon" days | P2-14, P5-17 |
| `tasks_due_soon_days` | `5` | The "due soon" days | P2-15, P5-18 |
| `calendar_color_products` | `'#007bff'` | The event color (hex code) for due products | P2-16, P5-20 |
| `calendar_color_tasks` | `'#28a745'` | The event color (hex code) for due tasks | P2-16, P5-20 |
| `calendar_color_chores` | `'#ffc107'` | The event color (hex code) for due chores | P2-16, P5-20 |
| `calendar_color_batteries` | `'#17a2b8'` | The event color (hex code) for due battery charge cycles | P2-16, P5-20 |
| `calendar_color_meal_plan` | `'#6c757d'` | The event color (hex code) for meal plan items | P2-16, P5-20 |

## Keys without a default (written at runtime)

| Key / pattern | Written by (legacy) | Consumers |
|---|---|---|
| `locale` | user settings page | P1-10, P5-02 |
| `datatables_state_<tableId>` | `grocy_datatables.js` (column order/visibility/sort) | P4-01 (new format allowed, ignore legacy JSON gracefully) |
| `datatables_rowGroup_<tableId>` | `grocy_datatables.js` | P4-01 |
| `stock_default_transfer_amount` | read in `transfer.js` without a default | P5-10 (add a default via P1-03 note) |
| other `data-setting-key` controls | settings pages (`*settings.blade.php`) bind inputs generically | each settings page WP |

Values are strings in the DB; legacy JS compares loosely (`"1"`, `"true"`, `1`). The new code must parse with a single helper (P2-01) and accept all legacy representations.
