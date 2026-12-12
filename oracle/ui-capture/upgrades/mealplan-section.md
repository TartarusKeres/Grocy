# /mealplansection/{sectionId}

- Legacy: `RecipesController::MealPlanSectionEditForm`
- Blade view: `views/mealplansectionform.blade.php`
- View JS: `public/viewjs/mealplansectionform.js`
- Release: B2 (owner P5-15). Route `/mealplansection/new` creates a section.
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Title "Create meal plan section" or "Edit meal plan section".
- Fields: Name (required, "A name is required"), Sort number (hint: "Sections will be ordered by that number on the meal plan"), Time (`time_info`).
- Save button.

## Query parameters
- `embedded=1`: hides the page chrome when shown inside another page (used from the meal plan's "Configure sections" flow).

## Keyboard
- Enter in an input submits the form.
