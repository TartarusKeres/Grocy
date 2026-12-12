# /productbarcodes/{productBarcodeId}

- Legacy: `StockController::ProductBarcodesEditForm`
- Blade view: `views/productbarcodeform.blade.php`
- View JS: `public/viewjs/productbarcodeform.js`
- Owner: P5-05. ADR-011: userfields are dropped. `/productbarcodes/new?product=<id>` is the create mode. Always opened as a dialog (`?embedded` from the product form's barcode table).
- Source: code (view, view JS, controller). Both modes checked on the runner (barcode 1, `new?product=1`).

## Layout
- Title "Edit Barcode" / "Create Barcode" with the subtitle "Barcode for product <name>" (runner: "Barcode for product Cookies" in create mode with `product=1`; barcode 1 shows an empty product name in the demo data).
- Fields: Barcode (text, required; runner barcode 1: `22111968`), Amount (number, default empty), Quantity unit (amount picker, options are the product's units), Store (select: empty, active stores), Note (text), camera scan button for the barcode, Save.
- The unit select and the amount are an optional pair: a barcode can set the amount and unit that a scan prefills in purchase, consume and so on.

## Query parameters
- `product=<id>` (create mode): the product the barcode belongs to (hidden `product_id`).

## Behaviour
- Save: `POST objects/product_barcodes` or `PUT objects/product_barcodes/{id}` with `barcode`, `amount` (from `display_amount`), `qu_id`, `shopping_location_id`, `note`; then posts ProductBarcodesChanged and CloseLastModal to the parent (the product form reloads its barcode table). Opened as a plain page, nothing visible happens after saving.
- The barcode is unique; a duplicate produces the generic save error. Barcode, unit and amount revalidate on every key up or change.
- Enter in an input saves.
