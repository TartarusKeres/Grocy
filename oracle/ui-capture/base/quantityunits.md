# /quantityunits

- Legacy: `StockController::QuantityUnitsList`
- Blade view: `views/quantityunits.blade.php`
- View JS: `public/viewjs/quantityunits.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Table: Name, Description. Add button opens `/quantityunit/new`.

## Query parameters
- `include_disabled`: shows disabled units.
