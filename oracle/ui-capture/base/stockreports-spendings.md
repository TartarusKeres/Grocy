# /stockreports/spendings

- Legacy: `StockReportsController::Spendings`
- Blade view: `views/stockreportspendings.blade.php`
- View JS: `public/viewjs/stockreportspendings.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Date range picker and a report table: Name, Total, Product group.

## Query parameters
- `start_date`, `end_date`: preset the date range (`stockreportspendings.js`).
