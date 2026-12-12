# /locations

- Legacy: `StockController::LocationsList`
- Blade view: `views/locations.blade.php`
- View JS: `public/viewjs/locations.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Table: Name, Description. Add button opens `/location/new`.

## Query parameters
- `include_disabled`: shows disabled locations.
