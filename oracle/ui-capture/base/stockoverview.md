# /stockoverview

- Legacy: `StockController::Overview`
- Blade view: `views/stockoverview.blade.php`
- View JS: `public/viewjs/stockoverview.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Per-row quick-consume and consume-all buttons (`product-{id}-consume-all-button`).
- Hidden helper columns for location, status and product group (used by the filters).
- Filter controls (location, product group, status, search).

## Query parameters
- `include_out_of_stock`, `product`, `location` and filter parameters are read by `stockoverview.js`.

## Behaviour
- Energy columns show the configured energy unit (`GROCY_ENERGY_UNIT`).
