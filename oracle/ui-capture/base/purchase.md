# /purchase

- Legacy: `StockController::Purchase`
- Blade view: `views/purchase.blade.php`
- View JS: `public/viewjs/purchase.js`
- Owner: P5-08. ADR-011: stock label type, label printer webhooks and userfields are dropped. Screenshot: `screens/purchase.png`.
- Source: code (view, view JS, controller). Fields, defaults after choosing a product (`?embedded&product=4`) and validation texts checked on the runner (`demo`, fixed clock); save and undo flows read from the JS.

## Layout
- Title "Purchase"; left form, right the product card (Product overview, Stock journal, Stock entries buttons; Stock amount, Stock value, Default location, Last purchased, Last used, Last price, Average price, Average shelf life, Spoil rate; "Price history" chart) which fills when a product is chosen.
- Scan mode toggle (button "Scan mode off/on", green or red) and a camera scan button next to the product picker.
- Fields: Product (picker), Amount (`#display_amount`, number), Quantity unit (select, disabled when the product has one unit), Due date (date picker with "Never overdue" checkbox → 2999-12-31), Price with radio "Unit price" (default) or "Total price", Store, Location, Note, button OK. Purchased date shows only when the user setting `show_purchased_date_on_purchase` is on. Due date, Price/Store and Location follow the due date, price and location tracking flags.
- After choosing product 4 (Crisps) on the runner: quantity unit Pack (disabled), price 1.93 (last price), store DemoSupermarket2 (last store), location Candy cupboard (default location), amount from `stock_default_purchase_amount`. Validation: "This cannot be lower than 0.0001 and needs to be a valid number with max. 4 decimal places" and "A due date is required".
- Tare weight products show an info box and the entered amount is the gross weight.

## Query parameters
- `product=<id>`: preselects the product. On the runner the details (unit, price, store, location) loaded with `embedded&product=4`; the plain `?product=4` only filled the name.
- `embedded`: dialog mode, used by the stock overview and entries menus.
- `flow=shoppinglistitemtostock` with `amount`, `quId`, `listitemid`: from the shopping list; selects the unit, converts the amount, and may auto-submit when `shopping_list_to_stock_workflow_auto_submit_when_prefilled` is on and the product has default due days.
- `flow=InplaceAddBarcodeToExistingProduct` with `barcode`: adds the barcode to the chosen product after saving.

## Behaviour
- Save: `POST stock/products/{id}/add` with `amount` (in stock units, via the unit factor), `price` (unit price; "total price" is divided by the amount; 0 when no price), `best_before_date`, `purchased_date`, `shopping_location_id`, `location_id`, `note`. If the product was found by barcode, the barcode's `last_price` is updated.
- Success: toast "Added %1$s of %2$s to stock" with an Undo link (`POST stock/transactions/{id}/undo`, toast "Transaction successfully undone"); warning "This is due earlier than already in stock items" when the setting is on. In a dialog it posts ProductChanged, AfterItemAdded (list item id), ShowSuccessMessage and CloseLastModal to the parent (not closed for the shopping list flow, which advances itself). Standalone, the form resets and focuses the product picker.
- Enter in an input saves. Changing the amount recalculates the price in the chosen price mode.
