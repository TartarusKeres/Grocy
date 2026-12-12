# /consume

- Legacy: `StockController::Consume`
- Blade view: `views/consume.blade.php`
- View JS: `public/viewjs/consume.js`
- Owner: P5-09. ADR-011: userfields and label printing are dropped.
- Screenshot: `screens/consume.png`.
- Source: code (view, view JS, controller). Fields and defaults after choosing a product (`?embedded&product=4`) checked on the runner; save and undo flows read from the JS.

## Layout
- Title "Consume"; same product card and scan mode controls as purchase.
- Fields: Product, Amount (default 1 or the product's quick consume amount), Quantity unit (disabled with one unit), Location (select, the default location marked "(Default location)"; runner: "Candy cupboard (Default location)"), Spoiled checkbox, "Use a specific stock item" checkbox with a select of stock entries (disabled until ticked), Recipe (picker, links the booking to a recipe). Tare weight products add a "consume exact amount" checkbox (`#consume-exact-amount`) and an info box.
- Buttons: OK (consume) and "Mark as opened".

## Query parameters
- `product=<id>`, `embedded`, `locationId=<id>`, `stockId=<stock id>` (from the stock entries menu): preselect the location and the specific stock entry. `flow=InplaceAddBarcodeToExistingProduct` with `barcode` as in purchase.

## Behaviour
- Consume: `POST stock/products/{id}/consume` with `amount`, `exact_amount`, `spoiled`, `allow_subproduct_substitution: true`, and when set `location_id`, `stock_entry_id`, `recipe_id`. Success toast "Removed %1$s of %2$s from stock" with Undo (`stock/transactions/{id}/undo`; toasts "Booking successfully undone" / "Transaction successfully undone"). In a dialog it posts ProductChanged and CloseLastModal.
- Mark as opened: `POST stock/products/{id}/open` (same body), toast "Marked %1$s of %2$s as opened" with Undo.
- Changing the location reloads the stock entry select with that location's entries; choosing a specific entry limits the amount to that entry.
- Enter in an input consumes.
