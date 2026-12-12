# /shoppinglocations

- Legacy: `StockController::ShoppingLocationsList`
- Blade view: `views/shoppinglocations.blade.php`
- View JS: `public/viewjs/shoppinglocations.js`
- Owner: P5-04. ADR-011: "Configure userfields" and userfield columns are dropped.
- Source: code (view, view JS, controller). Layout, rows, the Add dialog and `?include_disabled` checked on the runner (`demo`, fixed clock).

## Layout
- Title "Stores"; buttons Add and Configure userfields (dropped); Search input, "Show disabled" checkbox, Clear filter button.
- Table `#shoppinglocations-table`: Name, Description. First column: table-options (eye) menu and row buttons Edit and Delete. Sorted by Name. Runner: 2 stores (DemoSupermarket1, DemoSupermarket2).
- Disabled rows are muted (`text-muted`). The demo data has none, so this was only read in the view.

## Query parameters
- `include_disabled`: the server also returns inactive rows and the checkbox is ticked. Toggling the checkbox reloads the page with or without it (a full reload, filters are lost).

## Behaviour
- Add and Edit open the form in a dialog (`show-as-dialog-link`, iframe `shopping-locations0?embedded`shopping-locations1). Saving there posts a Reload message and the list page reloads.
- Delete: confirm "Are you sure you want to delete store "%s"?" (No / Yes), then `DELETE objects/shopping_locations/{id}` and reload the list. Errors only go to the console (no toast).
- Search: the value `all` clears the search (legacy quirk).
