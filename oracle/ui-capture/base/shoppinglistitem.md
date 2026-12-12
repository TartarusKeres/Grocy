# /shoppinglistitem/{itemId}

- Legacy: `StockController::ShoppingListItemEditForm`
- Blade view: `views/shoppinglistitemform.blade.php`
- View JS: `public/viewjs/shoppinglistitemform.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Shopping list select, product picker, amount with quantity unit, note, product-group info.
- Save button.

## Query parameters
- `list`, `amount`, `product`, `product-name`: prefill the form.
- `barcode` with `flow=InplaceAddBarcodeToExistingProduct`: adds the barcode to the product.
- `updateexistingproduct`: updates the existing product instead of creating a new item.
- `embedded`: closes after save.
