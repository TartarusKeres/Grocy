# /locations

- Legacy: `StockController::LocationsList`
- Blade view: `views/locations.blade.php`
- View JS: `public/viewjs/locations.js`
- Owner: P5-04. ADR-011: "Configure userfields" and userfield columns are dropped.
- Source: code (view, view JS, controller). Layout, rows, the Add dialog and `?include_disabled` checked on the runner (`demo`, fixed clock).

## Layout
- Title "Locations"; buttons Add and Configure userfields (dropped); Search input, "Show disabled" checkbox, Clear filter button.
- Table `#locations-table`: Name, Description. First column: table-options (eye) menu and row buttons Edit and Delete. Sorted by Name. Runner: 5 locations (Candy cupboard, Freezer, Fridge, Pantry, Tinned food cupboard).
- Disabled rows are muted (`text-muted`). The demo data has none, so this was only read in the view.

## Query parameters
- `include_disabled`: the server also returns inactive rows and the checkbox is ticked. Toggling the checkbox reloads the page with or without it (a full reload, filters are lost).

## Behaviour
- Add and Edit open the form in a dialog (`show-as-dialog-link`, iframe `locations0?embedded`locations1). Saving there posts a Reload message and the list page reloads.
- Delete: confirm "Are you sure you want to delete location "%s"?" (No / Yes), then `DELETE objects/locations/{id}` and reload the list. Errors only go to the console (no toast).
- Search: the value `all` clears the search (legacy quirk).
