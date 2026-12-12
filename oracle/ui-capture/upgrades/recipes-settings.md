# /recipessettings

- Legacy: `RecipesController::RecipesSettings`
- Blade view: `views/recipessettings.blade.php`
- View JS: `public/viewjs/recipessettings.js` (only loads the current values)
- Release: B2 (owner P5-14).
- Source: code, checked on the runner. No screenshot.

## Layout
- Title "Recipes settings".
- "Show the recipe list and the recipe side by side" (`recipes_show_list_side_by_side`).
- "Show a little checkbox next to each ingredient to mark it as done" (`recipes_show_ingredient_checkbox`; tooltip: the ingredient is crossed out when clicked, not saved, reset on reload).
- Heading "Recipe card": "Group ingredients by their product group" (`recipe_ingredients_group_by_product_group`).
- "OK" is a link back to `/recipes`. It does not save anything.

## Behaviour
- Each control saves itself when it changes: the shared `user-setting-control` handler in `public/js/grocy.js` calls `SaveUserSetting`. There is no save button.
