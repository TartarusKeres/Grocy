# /shoppinglistsettings

- Legacy: `StockController::ShoppingListSettings`
- Blade view: `views/shoppinglistsettings.blade.php`
- View JS: `public/viewjs/shoppinglistsettings.js`
- Owner: P5-12. ADR-011: the month-view calendar setting belongs to the dropped calendar and can go.
- Source: code (view, view JS). Page checked on the runner.

## Layout
- Title "Shopping list settings"; the shared header toggles (auto reload, clock, night mode, keep screen on) are repeated at the top of the page; button OK (→ `/`).
- Section "Shopping list": Show a month-view calendar (`shopping_list_show_calendar`), Round up quantity amounts to the nearest whole number (`shopping_list_round_up`), Automatically add products that are below their defined min. stock amount to the shopping list (`shopping_list_auto_add_below_min_stock_amount`) with a list select (`..._list_id`, enabled only while ticked).
- Section "Shopping list to stock workflow": Automatically do the booking using the last price and the amount of the shopping list item, if the product has "Default due days" set (`shopping_list_to_stock_workflow_auto_submit_when_prefilled`).

## Behaviour
- Each control saves its user setting immediately on change (`user-setting-control`, `PUT user/settings/<key>`).
