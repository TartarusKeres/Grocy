# /quantityunitconversion/{quConversionId}

- Legacy: `StockController::QuantityUnitConversionEditForm`
- Blade view: `views/quantityunitconversionform.blade.php`
- View JS: `public/viewjs/quantityunitconversionform.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- From unit, to unit, factor, product (optional). Save button.

## Query parameters
- `qu-unit`: returns to `/quantityunit/{id}` after save.
- `embedded`: closes instead of navigating.

## Behaviour
- Enter in any input submits.
- Creating a conversion inserts its reverse conversion (ADR-002 trigger parity).
