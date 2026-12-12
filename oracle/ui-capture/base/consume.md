# /consume

- Legacy: `StockController::Consume`
- Blade view: `views/consume.blade.php`
- View JS: `public/viewjs/consume.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Product picker, barcode scan mode toggle (`#scan-mode-button`).
- Amount with quantity unit select; "consume exact amount" checkbox (`#consume-exact-amount`).
- Location select (`#location_id`); optional specific stock entry (`#use_specific_stock_entry`, `#specific_stock_entry`).
- Spoiled checkbox (`#spoiled`).
- Buttons: Consume (`#save-consume-button`) and Mark as opened (`#save-mark-as-open-button`).
- Related links and tare-weight info.
