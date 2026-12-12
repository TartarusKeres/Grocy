# /mealplansections

- Legacy: `RecipesController::MealPlanSectionsList`
- Blade view: `views/mealplansections.blade.php`
- View JS: `public/viewjs/mealplansections.js`
- Release: B2 (owner P5-15).
- Source: code, checked on the runner. No screenshot.

## Layout
- Title "Meal plan sections"; Add opens `/mealplansection/new?embedded` in a dialog.
- Search, Clear filter.
- Table: Name, Sort number, Time (`time_info`). Sorted by sort number. Row buttons Edit (opens `/mealplansection/{id}?embedded` in a dialog) and Delete.
- The built-in unnamed section (id −1) is not listed (the server filters `id > 0`).

## Dialogs
- Confirm "Are you sure you want to delete meal plan section "%s"?", then `DELETE objects/meal_plan_sections/{id}` and reload.
- The add/edit dialog posts `Reload` to this page after saving.

## Query parameters
- None.
