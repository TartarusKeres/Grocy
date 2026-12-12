# /shoppinglist/{listId}

- Legacy: `StockController::ShoppingListEditForm`
- Blade view: `views/shoppinglistform.blade.php`
- View JS: `public/viewjs/shoppinglistform.js`
- Owner: P5-12. ADR-011: userfields dropped. `/shoppinglist/new` is the create mode. Opened as a dialog (`?embedded`) from the List actions menu (New shopping list, Edit shopping list).
- Source: code (view, view JS, controller). Both modes checked on the runner.

## Layout
- Title "Create shopping list" / "Edit shopping list"; one field Name (required); Save.

## Behaviour
- Save: validate, `POST objects/shopping_lists` or `PUT objects/shopping_lists/{id}`; then posts ShoppingListChanged (list id), Ready and CloseLastModal to the parent, which reloads on that list. It never reads `embedded`, so opened as a plain page, saving only posts to itself and nothing visible happens.
- Enter in the Name input saves.
