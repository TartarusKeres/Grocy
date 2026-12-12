# /location/{locationId}

- Legacy: `StockController::LocationEditForm`
- Blade view: `views/locationform.blade.php`
- View JS: `public/viewjs/locationform.js`
- Owner: P5-04. ADR-011: the userfields block is dropped. `/location/new` is the create mode of the same page.
- Source: code (view, view JS, controller). Fields checked on the runner.

## Layout
- Title "Edit location" (create: "Create location"); fields: Name (required), Active (checkbox, ticked by default in create mode), Description (textarea), Is freezer (checkbox; moving products from or to a freezer location adjusts their due date by the product settings; the form shows this as a tooltip); Save.
- Name is focused on load.

## Query parameters
- `embedded`: set when opened from a list or product form dialog. After saving the page posts a Reload message to the parent window (the parent reloads) instead of navigating to the list.

## Behaviour
- Save: validate, then `POST objects/locations` (create) or `PUT objects/locations/{id}`, then reload the parent (embedded) or go to `/locations`. Errors show "Error while saving, probably this item already exists" (name is unique).
- Enter in any text input saves; Enter in the textarea inserts a newline.
