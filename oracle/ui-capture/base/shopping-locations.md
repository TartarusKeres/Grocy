# /shoppinglocations

- Legacy: `StockController::ShoppingLocationsList`
- Blade view: `views/shoppinglocations.blade.php`
- View JS: `public/viewjs/shoppinglocations.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Table: Name, Description. Add button opens `/shoppinglocation/new`.

## Query parameters
- `include_disabled`: shows disabled shops.
