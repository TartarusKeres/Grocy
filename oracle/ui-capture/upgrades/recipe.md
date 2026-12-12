# /recipe/{recipeId}

- Legacy: `RecipesController::RecipeEditForm`
- Blade view: `views/recipeform.blade.php`
- View JS: `public/viewjs/recipeform.js`
- Release: B2 (owner P5-14). ADR-011: userfields ignored.
- Source: static read of the view and JS (P0-04b). Screenshot: `screens/recipe_1.png` (recipe id 1 "Pizza", demo fixture).

## Visible sections
- Title: "Create recipe" or "Edit recipe".
- Form: Name (required, message "A name is required"), Preparation (text area), Servings, Picture (upload with "No file selected", current picture with delete option "The current picture will be deleted on save", or "No picture available"), "Not check shopping list" checkbox (`#not_check_shoppinglist`).
- Save buttons: "Save & continue" (stays on the form to add ingredients and included recipes), "Save & return to recipes".
- Ingredients list (`#recipes-pos-table`): Product, Amount, Note, Ingredient group, Variable amount; per row buttons Show notes, Edit, Delete. "Add" button opens `/recipe/{id}/pos/new`.
- Included recipes list (`#recipes-includes-table`): Recipe, Servings; per row Edit and Delete. "Add" opens `#recipe-include-editform-modal`.
- Grocycode panel: download, and "Print on label printer" (`recipe-grocycode-label-print`, dropped by ADR-011).

## Dialogs
- Included recipe modal (`#recipe-include-editform-modal`): recipe picker and servings; saves via `objects/recipes_nestings`.
- Delete confirmations for ingredient, included recipe and picture.

## Query parameters
- None read by the view JS.

## User settings read
- `stock_decimal_places_amounts`.

## Keyboard
- Enter in a form input submits the form (`keydown` handler). No other shortcuts.
