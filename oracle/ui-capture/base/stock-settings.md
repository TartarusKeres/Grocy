# /stocksettings

- Legacy: `StockController::StockSettings`
- Blade view: `views/stocksettings.blade.php`
- View JS: `public/viewjs/stocksettings.js`
- Owner: P5-07. ADR-011: "Default stock entry label" and the label printer preset are dropped.
- Source: code (view, view JS, controller). Sections, labels and selects checked on the runner.

## Layout
Title "Stock settings"; button OK (→ `/`). Controls, by section (id in brackets; every control saves on change as a user setting, same as `/usersettings`):
- Presets for new products: Location (`product_presets_location_id`), Product group (`product_presets_product_group_id`), Quantity unit (`product_presets_qu_id`) (selects with an empty first option), Default due days (number), Treat opened as out of stock (checkbox; only with the opened-tracking feature).
- Stock overview: Due soon days (`stock_due_soon_days`), Show an icon if the product is already on the shopping list, Show all out of stock products.
- Purchase: Default amount for purchase, Show purchased date on purchase and inventory page (otherwise the purchased date defaults to today), Show a warning when the due date of the purchased product is earlier than the next due date in stock.
- Consume: Default amount for consume, Use the product's "Quick consume amount" (ticking disables the default amount input).
- Common: Decimal places allowed for amounts, for prices (input), for prices (display), Add decimal separator automatically for price inputs.

## Behaviour
- The presets feed the product form (`product.md`); the amount defaults and decimal places feed purchase, consume, transfer, inventory and all number inputs (`RefreshLocaleNumberInput`).
