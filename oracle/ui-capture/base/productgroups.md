# /productgroups

- Legacy: `StockController::ProductGroupsList`
- Blade view: `views/productgroups.blade.php`
- View JS: `public/viewjs/productgroups.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Table: Name, Description, Product count. Add button opens `/productgroup/new`.

## Query parameters
- `include_disabled`: shows disabled groups.
