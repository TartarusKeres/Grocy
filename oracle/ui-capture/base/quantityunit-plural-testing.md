# /quantityunitpluraltesting

- Legacy: `StockController::QuantityUnitPluralFormTesting`
- Blade view: `views/quantityunitpluraltesting.blade.php`
- View JS: `public/viewjs/quantityunitpluraltesting.js`
- Owner: P5-04. ADR-011: English only, so this page is only reachable from the quantity unit form's "Test plural forms" button, which does not appear for English (2 plural forms). Keep the route only if P5-04 keeps the button; otherwise drop it.
- Source: code (view, view JS, controller). Page checked on the runner.

## Layout
- Title "Quantity unit plural form testing"; select "Quantity unit" (empty option plus all units), number input "Amount", and "Result:" with the text under the title.
- Typing in Amount or changing the select recomputes the result with `__n(amount, singular, plural)` (singular form from `name`, plural from `name_plural`) and flashes the title. Nothing is shown until both a unit and an amount are set.

## Query parameters
- `qu=<id>`: preselects the unit (and triggers the calculation). The quantity unit form opens this page in an `embedded` iframe dialog.
- Amount is focused on load.
