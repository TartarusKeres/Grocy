# /quantityunits

- Legacy: `StockController::QuantityUnitsList`
- Blade view: `views/quantityunits.blade.php`
- View JS: `public/viewjs/quantityunits.js`
- Owner: P5-04. ADR-011: "Configure userfields" and userfield columns are dropped.
- Source: code (view, view JS, controller). Layout, rows and `?include_disabled` checked on the runner (`demo`, fixed clock).

## Layout
- Title "Quantity units"; buttons Add (→ `/quantityunit/new`, a normal page, not a dialog) and Configure userfields (dropped); Search, "Show disabled" checkbox, Clear filter.
- Table `#quantityunits-table`: Name, Description; first column has the table-options (eye) menu and row buttons Edit (→ `/quantityunit/{id}`) and Delete. Sorted by Name. Runner: 13 units (Bottle, Bunch, Can, Glass, Gram, Kilogram, Liter, Milliliter, Pack, Piece, Pint, Slice, Tin).
- Disabled rows are muted (`text-muted`); the demo data has none.

## Query parameters
- `include_disabled`: also lists inactive units; the checkbox reloads the page with or without it.

## Behaviour
- Delete: confirm `Are you sure you want to delete quantity unit "%s"?` (No / Yes), `DELETE objects/quantity_units/{id}`, reload `/quantityunits`. Errors only go to the console.
- Search value `all` clears the filter (legacy quirk).
