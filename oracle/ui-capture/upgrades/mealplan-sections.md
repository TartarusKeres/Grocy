# /mealplansections

- Legacy: `RecipesController::MealPlanSectionsList`
- Blade view: `views/mealplansections.blade.php`
- View JS: `public/viewjs/mealplansections.js`
- Release: B2 (owner P5-15).
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Title "Meal plan sections". Toolbar: Add (opens `/mealplansection/new`), search box, "Clear filter".
- Table (`table options` menu): Name, Sort number, Time. Row actions: Edit this item, Delete this item.

## Dialogs
- Confirm dialog before delete (`objects/meal_plan_sections/{id}`).

## Query parameters
- None read by the view JS.
