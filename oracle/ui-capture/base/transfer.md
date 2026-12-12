# /transfer

- Legacy: `StockController::Transfer`
- Blade view: `views/transfer.blade.php`
- View JS: `public/viewjs/transfer.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Product picker, amount with quantity unit select.
- From location (`#location_id_from`) and to location (`#location_id_to`).
- Optional specific stock entry (`#use_specific_stock_entry`, `#specific_stock_entry`).
- Transfer button `#save-transfer-button`. Tare-weight info.
