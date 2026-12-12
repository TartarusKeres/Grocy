# /transfer

- Legacy: `StockController::Transfer`
- Blade view: `views/transfer.blade.php`
- View JS: `public/viewjs/transfer.js`
- Owner: P5-10. ADR-011: userfields are dropped.
- Screenshot: `screens/transfer.png`.
- Source: code (view, view JS, controller). Fields, defaults and validation text checked on the runner (`?embedded&product=4`); save and undo read from the JS.

## Layout
- Title "Transfer"; product card on the right as in purchase. Fields: Product, From location (select; default location preselected, marked "(Default location)"), Amount, Quantity unit, To location (select; the From location is hidden from it; "A location is required"), "Use a specific stock item" checkbox with a stock entry select (disabled until ticked), button OK. Amount validation "This must between 0.0001 and <stock in From location> and needs to be a valid number with max. 4 decimal places" (runner: max 5).

## Query parameters
- `product=<id>`, `embedded`, `locationId=<id>` (preselects From), `stockId=<id>` (preselects the entry, from the stock entries menu). A Grocycode scan (`grcy:p:<product>:<stock id>`) in the product field also preselects the entry. `flow=InplaceAddBarcodeToExistingProduct` as in purchase.

## Behaviour
- Save: `POST stock/products/{id}/transfer` with `amount`, `location_id_from`, `location_id_to`, optionally `stock_entry_id`. Toast "Transfered %1$s of %2$s from %3$s to %4$s" (legacy spelling) with Undo. In a dialog it posts ProductChanged and CloseLastModal. Tare weight products subtract the tare weight from the amount.
- Enter in an input saves.
