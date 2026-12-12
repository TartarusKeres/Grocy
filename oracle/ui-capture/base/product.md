# /product/{productId}

- Legacy: `StockController::ProductEditForm`
- Blade view: `views/productform.blade.php`
- View JS: `public/viewjs/productform.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Large form for one product: name, description, location, product group, default store, quantity units (stock, purchase, consume, price), min stock, due-date settings, picture, barcodes, parent product.
- Save button. Enter in any input submits.

## Query parameters
- `flow=InplaceNewProductWithName`: pre-fills `name` from the `name` parameter.
- `flow=...`, `returnto`, `closeAfterCreation`: control where the page goes after save (`productform.js`).

## Behaviour
- In create mode the quantity-unit defaults are pre-filled from settings (`stock_presets` in `stocksettings`).
- Saving a new product creates factor-1 conversions for its units (legacy quirk, see `oracle/fixtures/README.md`).
