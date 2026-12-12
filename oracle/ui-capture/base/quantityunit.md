# /quantityunit/{quantityunitId}

- Legacy: `StockController::QuantityUnitEditForm`
- Blade view: `views/quantityunitform.blade.php`
- View JS: `public/viewjs/quantityunitform.js`
- Owner: P5-04. ADR-011: userfields are dropped. English only: the plural forms textarea and the "Test plural forms" button exist only when the language has more than 2 plural forms, so they never appear. `/quantityunit/new` is the create mode.
- Source: code (view, view JS, controller). Form, conversions table, Enter key and create mode checked on the runner.

## Layout
- Title "Edit quantity unit" / "Create quantity unit". Fields: Name in singular form (required, "A name is required"), Name in plural form, Active (ticked by default in create mode), Description.
- Buttons: "Save & continue" (saves, then reloads the edit page; in create mode it opens `/quantityunit/{new id}`) and "Save & return to quantity units" (→ `/quantityunits`). In create mode a hint "Save & continue to add conversions" is shown.
- Right column "Default conversions", hidden in create mode. Headline "1 %s is the same as..." (shows the typed name, updated on keyup). Add button (disabled while the form is invalid) opens `/quantityunitconversion/new?embedded&qu-unit={id}` in a dialog. Table `#qu-conversions-table`: Factor, Unit; row buttons Edit (dialog `/quantityunitconversion/{id}?embedded&qu-unit={id}`) and Delete. Runner: unit 1 has no default conversions (table shows "No data available in table").

## Query parameters
- `embedded`: after saving, post Reload to the parent window instead of navigating.

## Behaviour
- Save: `POST objects/quantity_units` or `PUT objects/quantity_units/{id}`; error "Error while saving, probably this item already exists" (name is unique).
- Delete conversion: confirm "Are you sure you want to remove this conversion?", `DELETE objects/quantity_unit_conversions/{id}`, reload the page.
- Legacy bug: Enter in an input does nothing. The keydown handler clicks `#save-quantityunit-button`, but the buttons only have the class `save-quantityunit-button` (runner: Enter sent no write request).
