# /shoppinglist

- Legacy: `StockController::ShoppingList`
- Blade view: `views/shoppinglist.blade.php`
- View JS: `public/viewjs/shoppinglist.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

- "Add item" button opens `/shoppinglistitem/new?embedded&list=<id>`.
- Shopping list table: Product / note, Amount, Product group, Status (hidden), Last price (unit and total), Default store, Barcodes.
- Notes section (`<h5>Notes`).

## Query parameters
- Parameters are read by `shoppinglist.js` to preselect the list and filters.
- Row opens the item form (`/shoppinglistitem/{id}`).
## Actions
