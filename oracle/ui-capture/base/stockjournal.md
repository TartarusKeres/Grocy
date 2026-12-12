# /stockjournal

- Legacy: `StockController::Journal`
- Blade view: `views/stockjournal.blade.php`
- View JS: `public/viewjs/stockjournal.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Journal table: Product, Amount, Transaction time, Transaction type, Location, Done by, Note.
- Filters: product, transaction type, user, date range (`#daterange-filter`).

## Query parameters
- `product`: preselects the product filter.
- `months`: preselects the date-range filter.
- `embedded`: hides page chrome.
