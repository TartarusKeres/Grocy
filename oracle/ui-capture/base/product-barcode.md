# /productbarcodes/{productBarcodeId}

- Legacy: `StockController::ProductBarcodesEditForm`
- Blade view: `views/productbarcodeform.blade.php`
- View JS: `public/viewjs/productbarcodeform.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Barcode input, amount with quantity unit select, shopping location select, note.
- Save button.

## Behaviour
- Changing the quantity unit or amount updates the displayed factor.
