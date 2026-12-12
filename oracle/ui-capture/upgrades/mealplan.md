# /mealplan

- Legacy: `RecipesController::MealPlan`
- Blade view: `views/mealplan.blade.php`
- View JS: `public/viewjs/mealplan.js` (largest of the group, FullCalendar agenda)
- Release: B2 (owner P5-15). ADR-011: userfields and calendar references ignored (the meal plan itself stays; the calendar page `/calendar` is dropped).
- Source: static read of the view and JS (P0-04b). Screenshot: `screens/mealplan.png` (demo fixture, desktop).

## Visible sections
- Title "Meal plan". Toolbar: Print (`#print-meal-plan-button`, prints the page), "Configure sections" (link to `/mealplansections`).
- Main area: FullCalendar agenda (week by default; day view when the window is narrower than 768 px or `days=0`). Entries are grouped by section (`mealplan_section`).
- Each entry shows the recipe or product name, servings, and a note. Entries are editable by click.
- Section headers are the meal plan sections (sorted by `sort_number`); an empty-name section holds entries with no section.

## Dialogs (all Bootstrap modals)
- Add recipe (`#add-recipe-modal`): RecipePicker, servings, section, date.
- Add product (`#add-product-modal`): ProductPicker, ProductAmountPicker, section, date.
- Add note (`#add-note-modal`): free text note, section, date.
- Copy day (`#copy-day-modal`): copy all entries of one day to a target date (`copy_to_date`).
- Camera barcode scanner (`CameraBarcodeScanner`) is opened from the product entry dialog (P4-10 owns the scanner).
- Confirm before delete.

## Query parameters
- `start=<date>`: initial date of the calendar.
- `days=0`: forces the day view.

## API used
- `POST objects/meal_plan`, `PUT objects/meal_plan/{id}`, `DELETE` of entries; `PUT objects/recipes/{id}` for recipe servings.

## Keyboard
- Enter in `#add-recipe-form`, `#add-product-form` inputs and in `#servings` submits the active dialog's form. No global shortcuts.
