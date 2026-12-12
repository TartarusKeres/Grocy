# /locationcontentsheet

- Legacy: `StockController::LocationContentSheet`
- Blade view: `views/locationcontentsheet.blade.php`
- View JS: `public/viewjs/locationcontentsheet.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Printable table of products in stock per location: Product, Amount, Consumed amount.

## Query parameters
- `include_out_of_stock`: includes products with zero stock.
