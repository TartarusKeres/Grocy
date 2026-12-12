# /inventory

- Legacy: `StockController::Inventory`
- Blade view: `views/inventory.blade.php`
- View JS: `public/viewjs/inventory.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Product picker, new stock amount with quantity unit select (`#qu_id`).
- Change-info panel (`#inventory-change-info`) showing the delta against current stock.
- Price, Location, Due date, Note, stock label type.
- Save button `#save-inventory-button`.
