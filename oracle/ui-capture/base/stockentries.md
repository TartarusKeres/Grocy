# /stockentries

- Legacy: `StockController::Stockentries`
- Blade view: `views/stockentries.blade.php`
- View JS: `public/viewjs/stockentries.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Stock entries table: Product, Amount, Due date, Location, Store, Price, Purchased date (hidden), Timestamp, Note.

## Query parameters
- `embedded`: hides the page chrome when shown inside another page.

## Actions
- Row opens the stock entry form.
