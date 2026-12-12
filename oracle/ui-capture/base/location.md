# /location/{locationId}

- Legacy: `StockController::LocationEditForm`
- Blade view: `views/locationform.blade.php`
- View JS: `public/viewjs/locationform.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Name, description, "is freezer" checkbox. Save button.

## Query parameters
- `embedded`: closes after save instead of navigating.

## Behaviour
- Enter in any input submits.
