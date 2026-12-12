# /recipes

- Legacy: `RecipesController::Overview`
- Blade view: `views/recipes.blade.php`
- View JS: `public/viewjs/recipes.js`
- Release: B2 (owner P5-13). ADR-011: userfields ignored.
- Source: static read of the view and JS (P0-04b). Screenshot: `screens/recipes.png` (demo fixture, desktop 1440 px, 128 colours).

## Visible sections
- Page title "Recipes", toolbar: "Add" button (new recipe), search box, status filter, "Clear filter".
- Status filter values: All, Enough in stock, Not enough in stock but already on the shopping list, Not enough in stock.
- Two tabs: **List** (`#list`, table `#recipes-table`) and **Gallery** (`#gallery`, cards).
- Table columns: Name, Desired servings, Due score, Requirements fulfilled. Hidden sort/filter helper columns: status, status for grouping, ingredient product names.
- Row actions: Edit, Add to meal plan, Delete, Copy, Download Grocycode, Print Grocycode on label printer (label printing dropped by ADR-011).
- Side panel (`recipe-content-container`): ingredients and preparation of the selected recipe, with the buttons "Consume" (`recipe-consume`), "Add not fulfilled products to shopping list" (`recipe-shopping-list`, disabled when already fulfilled) and "Print" (`recipe-print`).

## Query parameters
- `tab=gallery` opens the gallery tab. The last tab is also kept in `localStorage` (`recipes_last_tab_id`).
- `recipe=<id>` pre-selects a recipe (used when the side-by-side setting redirects from the gallery).
- `status=<value>` and `search=<text>` pre-fill the filters.

## Dialogs
- "Add to meal plan" modal (`#add-to-mealplan-modal`): date picker, section picker (`#section_id`), servings; saves via `POST objects/meal_plan`.
- Confirm dialog before consume and before delete.

## User settings read
- `recipes_show_list_side_by_side`: list and recipe shown side by side (otherwise the gallery link is followed).
- `recipes_show_ingredient_checkbox`: checkbox per ingredient in the side panel.
- `recipe_ingredients_group_by_product_group`: group ingredients by product group.
- `stock_decimal_places_amounts`: amount formatting.

## Keyboard
- No global shortcuts. Only the table search field responds to typing.
