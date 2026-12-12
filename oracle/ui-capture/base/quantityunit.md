# /quantityunit/{quantityunitId}

- Legacy: `StockController::QuantityUnitEditForm`
- Blade view: `views/quantityunitform.blade.php`
- View JS: `public/viewjs/quantityunitform.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Name, name plural forms, description. Save button.

## Query parameters
- `embedded`: when present, the page closes after save and returns to the caller.

## Behaviour
- Enter in any input submits.
