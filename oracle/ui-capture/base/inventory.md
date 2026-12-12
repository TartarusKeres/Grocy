# /inventory

- Legacy: `StockController::Inventory`
- Blade view: `views/inventory.blade.php`
- View JS: `public/viewjs/inventory.js`
- Owner: P5-10. ADR-011: stock label type and userfields are dropped.
- Screenshot: `screens/inventory.png`.
- Source: code (view, view JS, controller). Fields, defaults and validation text checked on the runner (`?embedded&product=4`); save flow read from the JS.

## Layout
- Title "Inventory"; product card on the right. Fields: Product, New stock amount (prefilled with the current stock; runner: 5), Quantity unit, Due date (date picker, "Never overdue"), Price (prefilled with the last price, per stock unit), Store, Location, Note, button OK. Purchased date shows with `show_purchased_date_on_purchase`. Validation "This cannot be lower than 0 or equal <current stock> and needs to be a valid number with max. 4 decimal places": the new amount must differ from the current one.
- Due date, price, store and location follow the feature flags. Tare weight products enter the gross weight.

## Query parameters
- `product=<id>` and `embedded` (dialog from the stock overview and entries menus); `flow=InplaceAddBarcodeToExistingProduct` with `barcode` as in purchase.

## Behaviour
- Save: `POST stock/products/{id}/inventory` with `new_amount`, `best_before_date`, `note`, `price` (per stock unit, via the unit factor; empty when none), `shopping_location_id`, `location_id`, `purchased_date`. Server: a higher amount books a purchase (inventory correction), a lower one consumes.
- Success toast "Stock amount of %1$s is now %2$s" with Undo (`stock/transactions/{id}/undo`). In a dialog it posts ProductChanged and CloseLastModal.
- Enter in an input saves.
