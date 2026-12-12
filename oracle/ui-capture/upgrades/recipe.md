# /recipe/{recipeId}

- Legacy: `RecipesController::RecipeEditForm`
- Blade view: `views/recipeform.blade.php`
- View JS: `public/viewjs/recipeform.js`
- Release: B2 (owner P5-14). ADR-011: userfields and "Print on label printer" are dropped. `/recipe/new` creates a recipe.
- Source: code. Fields, tables and panels checked on the runner (`/recipe/1` "Pizza" and `/recipe/new`). Screenshot: `screens/recipe_1.png`.

## Layout
- Title "Create recipe" or "Edit recipe".
- Left column:
  - Name (required, "A name is required");
  - Servings (`base_servings`, hint "The ingredients listed here result in this amount of servings");
  - "Do not check against the shopping list when adding missing items to it" (`not_check_shoppinglist`, tooltip);
  - Produces product (product picker with camera scan button; hint "When a product is selected, one unit (per serving in stock quantity unit) will be added to stock on consuming this recipe");
  - Preparation (rich-text editor, Summernote);
  - buttons "Save & continue" (back to `/recipe/{id}`) and "Save & return to recipes" (→ `/recipes?recipe={id}`). In create mode a hint says "Save & continue to add ingredients and included recipes".
- Right column, edit mode only:
  - Ingredients list: Product, Amount (or the variable amount text), Note (Show notes button, disabled when empty). Rows are grouped by ingredient group (hidden column). Row buttons Edit, Delete; Add button.
  - Included recipes: Recipe, Servings; Edit, Delete; Add.
  - Picture: file input with delete button, the current picture or "No picture available". Delete shows "The current picture will be deleted on save".
  - Grocycode: image (`/recipe/{id}/grocycode?size=60`) and Download.

## Dialogs
- Ingredient add/edit: `/recipe/{id}/pos/new?embedded` or `/recipe/{id}/pos/{posId}?embedded&product=<productId>` in an iframe dialog. After saving, the dialog posts `IngredientsChanged`; this page then saves the recipe (PUT) and reloads.
- Included recipe (`#recipe-include-editform-modal`): title "Add included recipe" or "Edit included recipe", Recipe picker, Servings; saves `objects/recipes_nestings`. Opening it first saves the recipe form (PUT).
- Yes/No confirms for deleting an ingredient and removing an included recipe. "Show notes" uses a plain alert.

## API used
- `POST objects/recipes` (create), `PUT objects/recipes/{id}` (edit); picture upload to file group `recipepictures` and delete; `DELETE objects/recipes_pos/{id}`; `objects/recipes_nestings` POST, PUT, DELETE.

## Query parameters
- None besides the global `embedded`.

## Keyboard
- Legacy bug, confirmed on the runner: Enter in a form input does nothing. The handler clicks `#save-recipe-button`, which does not exist (the buttons use the class `save-recipe`).
