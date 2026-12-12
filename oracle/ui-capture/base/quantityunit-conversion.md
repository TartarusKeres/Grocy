# /quantityunitconversion/{quConversionId}

- Legacy: `StockController::QuantityUnitConversionEditForm`
- Blade view: `views/quantityunitconversionform.blade.php`
- View JS: `public/viewjs/quantityunitconversionform.js`
- Owner: P5-04 (opened from the product form too: P5-06). ADR-011: userfields are dropped. `/quantityunitconversion/new` is the create mode.
- Source: code (view, view JS, controller). Title variants, disabled select and info texts checked on the runner.

## Layout
- Title "Edit QU conversion" / "Create QU conversion" with a subtitle: "Default for QU <unit>" (when `qu-unit` is given) or "Override for product <product>" (when `product` is given).
- Fields: Quantity unit from, Quantity unit to (both required; empty first option; active units), Factor (number). Save button.
- Two info lines, shown once both units are chosen: "This means 1 %1$s is the same as %2$s %3$s" for the conversion (factor) and for the inverse (1 / factor). Runner: Pack to Piece factor 10 → "1 Pack is the same as 10 Pieces" and "1 Piece is the same as 0.1 Packs".
- Validation: To unit must differ from From unit ("This cannot be equal to %s").

## Query parameters
- `qu-unit=<id>`: the From select is preselected to that unit and disabled (the JS still sends it); after save the page returns to `/quantityunit/{id}` or, if embedded, posts Reload to the parent.
- `product=<id>`: adds a hidden `product_id` (override for that product) and preselects From with the product's stock unit (runner: product 1 → Pack).
- `embedded`: used in dialogs.
- Without `qu-unit` the save posts ProductQUConversionChanged and CloseLastModal to the parent (the product form's dialog).

## Behaviour
- Save: `POST objects/quantity_unit_conversions` or `PUT .../{id}`. The server trigger also creates the reverse conversion (ADR-002 trigger parity). Error "Error while saving, probably this item already exists".
- Enter in any input saves.
