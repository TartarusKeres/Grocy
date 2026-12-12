# /shoppinglocation/{shoppingLocationId}

- Legacy: `StockController::ShoppingLocationEditForm`
- Blade view: `views/shoppinglocationform.blade.php`
- View JS: `public/viewjs/shoppinglocationform.js`
- Owner: P5-04. ADR-011: the userfields block is dropped. `/shoppinglocation/new` is the create mode of the same page.
- Source: code (view, view JS, controller). Fields checked on the runner.

## Layout
- Title "Edit store" (create: "Create store"); fields: Name (required), Active (checkbox, ticked by default in create mode), Description (textarea); Save.
- Name is focused on load.

## Query parameters
- `embedded`: set when opened from a list or product form dialog. After saving the page posts a Reload message to the parent window (the parent reloads) instead of navigating to the list.

## Behaviour
- Save: validate, then `POST objects/shopping_locations` (create) or `PUT objects/shopping_locations/{id}`, then reload the parent (embedded) or go to `/shoppinglocations`. Errors show "Error while saving, probably this item already exists" (name is unique).
- Enter in any text input saves; Enter in the textarea inserts a newline.
