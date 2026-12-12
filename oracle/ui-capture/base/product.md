# /product/{productId}

- Legacy: `StockController::ProductEditForm`
- Blade view: `views/productform.blade.php`
- View JS: `public/viewjs/productform.js`
- Owner: P5-06. ADR-011: userfields, the stock label type, and the label printer Grocycode button are dropped. `/product/new` is the create mode. Screenshot: `screens/product_1.png`.
- Source: code (view, view JS, controller). Fields, defaults (edit product 29 "Beer" and create mode) and sections checked on the runner (`demo`, fixed clock). Save flows read from the JS.

## Layout
Title "Edit product" / "Create product". One long form, no tabs (labels as rendered):
- Name (required), Active, Parent product (picker), Description (rich text editor).
- Default location (required; create mode preselects the preset location, runner: Pantry), Default consume location, Move on open, Default store, Product group (create mode preselects the preset group).
- Minimum stock amount, Accumulate sub products min. stock amount, Treat opened as out of stock (default ticked in the runner).
- Due date type (Best before date, value 1, or Expiration date, value 2), Default due days, Default due days after opened, after freezing, after thawing (numbers; -1 means never), Should not be frozen.
- Quantity unit stock (required), Default quantity unit purchase, consume and for prices (create mode presets all four to the preset unit, runner: Pack; changing the stock unit moves the others along when they were unset or equal to the old stock unit). Each shows the conversion hint "1 <unit> = x <stock unit>" (`input-group-qu`).
- Enable tare weight handling with Tare weight (disabled until ticked), "Disable stock fulfillment checking for this ingredient", Energy (kcal per stock unit), Quick consume amount, Quick open amount (both default 1), Default purchase price type (Unspecified, Unit price, Total price), Can't be opened, Never show on stock overview, Disable own stock.
- Buttons "Save & continue" and "Save & return to products" (the second is hidden when `flow` or `returnto` is given). In create mode the hint "Save & continue to add quantity unit conversions & barcodes" replaces the sections below.
- Edit mode only: section Barcodes (table with Add; dialog `/productbarcodes/new?embedded&product=<id>` and edit/delete per row), section Grocycode (image, Download; the label print button is dropped), section "Product specific QU conversions" (table with Add, edit, delete, and "Show resolved conversions" → `/quantityunitconversionsresolved?embedded&product=<id>`), buttons "Stock entries" and "Stock journal" (dialogs). Section Picture (file input, current picture, delete button, hint "No picture available").

## Query parameters
- `flow=InplaceNewProductWithName` with `name`: prefills the name; after saving, go to `returnto` with `&product-name=<name>` so the calling form (purchase, shopping list item, recipe ingredient) selects the new product. `flow=InplaceNewProductByExternalBarcodeLookupPlugin` also applies the presets.
- `returnto=<path>`: where to go after saving (instead of the product page). `closeAfterCreation`: close the window after saving.

## Behaviour
- Save: validate; `POST objects/products` (create) or `PUT objects/products/{id}` with the form values (`product_id` is renamed to `parent_product_id`); the picture is uploaded to `productpictures` under a random-prefixed name; a deleted picture is removed and `picture_file_name` set to null. Redirect: "Save & continue" goes to `/product/{id}`, "Save & return" goes to `/products?product=<id>` (the products list reads no `product` parameter, so it is ignored), or `returnto` / reload. Error "Error while saving, probably this item already exists".
- Creating a product makes the server add factor-1 conversions for its units (see `oracle/fixtures/README.md`).
- Choosing a parent product disables Minimum stock amount when the parent accumulates its sub products' min. stock.
- Delete barcode / delete conversion: confirm "Are you sure you want to remove this barcode?" / "...this conversion?", `DELETE objects/product_barcodes/{id}` / `objects/quantity_unit_conversions/{id}`, reload. The page reloads on ProductBarcodesChanged and ProductQUConversionChanged from the dialogs.
- Enter in an input saves through the button with class `default-submit-button` (set on one of the two save buttons depending on the mode). Legacy picture bug as in the user form: the picture is uploaded after the product is saved.
