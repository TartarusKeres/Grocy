# /mealplansection/{sectionId}

- Legacy: `RecipesController::MealPlanSectionEditForm`
- Blade view: `views/mealplansectionform.blade.php`
- View JS: `public/viewjs/mealplansectionform.js`
- Release: B2 (owner P5-15). `/mealplansection/new` creates a section. The sections list opens this page in a dialog (`?embedded`).
- Source: code, checked on the runner. No screenshot.

## Layout
- Title "Create meal plan section" or "Edit meal plan section".
- Name (required, "A name is required"), Sort number (number, min 0, hint "Sections will be ordered by that number on the meal plan"), Time (`time_info`, a time input).
- Save.

## Behaviour
- `POST objects/meal_plan_sections` or `PUT objects/meal_plan_sections/{id}`. With `embedded` it posts `Reload` to the parent window, otherwise it goes to `/mealplansections`.

## Query parameters
- `embedded`.

## Keyboard
- Legacy bug, confirmed on the runner: Enter does nothing. The handler clicks `#save-mealplansections-button`; the button is `#save-mealplansection-button`.
