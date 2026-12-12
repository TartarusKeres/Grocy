# /recipessettings

- Legacy: `RecipesController::RecipesSettings`
- Blade view: `views/recipessettings.blade.php`
- View JS: `public/viewjs/recipessettings.js`
- Release: B2 (owner P5-14).
- Source: static read of the view (P0-04b). No screenshot.

## Visible sections
- Title "Recipes settings".
- Recipe card group:
  - "Show the recipe list and the recipe side by side" (`recipes_show_list_side_by_side`).
  - "Group ingredients by their product group" (`recipe_ingredients_group_by_product_group`).
  - Ingredient checkbox option (`recipes_show_ingredient_checkbox`).
- "OK" button saves each setting as a user setting.

## Query parameters
- None.

## User settings written
- The three keys above. Each change is saved immediately as a user setting.
