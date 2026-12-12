# /purchase

- Legacy: `StockController::Purchase`
- Blade view: `views/purchase.blade.php`
- View JS: `public/viewjs/purchase.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Product picker (`#product_id`) and barcode scan mode toggle (`#scan-mode-button`).
- Amount (`#display_amount`) with quantity unit select (`#qu_id`).
- Price with radio choice: total price or unit price (`#price-type-total-price`, `#price-type-unit-price`); price updates on keyup.
- Due date (datetimepicker, with "Never overdue" shortcut = 2999-12-31), Location, Store, Note.
- Stock label type and tare-weight info.
- Related links panel (`#related-links`).
- Save button `#save-purchase-button`.

## Query parameters
- Product, amount and barcode prefill are read by `purchase.js` (product picker flow).

## Behaviour
- Changing the amount recalculates the price in the selected price mode.
- Enter in an input submits via the form handler.
