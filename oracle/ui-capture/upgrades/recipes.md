# /recipes

- Legacy: `RecipesController::Overview`
- Blade view: `views/recipes.blade.php`
- View JS: `public/viewjs/recipes.js`
- Release: B2 (owner P5-13). ADR-011: userfield columns and "Print Recipe Grocycode on label printer" are dropped.
- Source: code (view, view JS, controller). Layout, filters, menus and dialogs checked on the `demo` runner. Screenshot: `screens/recipes.png`.

## Layout
- Title "Recipes", button Add (→ `/recipe/new`).
- Filters: Search, Status (All / Enough in stock / Not enough in stock, but already on the shopping list / Not enough in stock), Clear filter.
- Tabs List and Gallery. The last tab used is kept in `localStorage` (`recipes_last_tab_id`).
- List table: Name, Desired servings (hidden by default; table options can show it), Due score (help tooltip), Requirements fulfilled (icon and text such as "Not enough in stock, 3 ingredients missing"). Hidden helper columns hold the status for sorting, filtering and grouping. Sorted by name; the first row is selected.
- Row: Edit button (→ `/recipe/{id}`); menu Add to meal plan, Delete this item, Copy, Download Recipe Grocycode (`/recipe/{id}/grocycode?download=true`).
- Gallery: one card per recipe (picture, name, status, Edit, Delete, Add to meal plan).
- Recipe panel (right half when `recipes_show_list_side_by_side` is on, the default):
  - picture, name, buttons Consume all ingredients needed by this recipe, Put missing products on shopping list (disabled when the missing items are already on the list), Expand to fullscreen, Print;
  - kcal per serving (only when > 0), Costs (price tracking), Desired servings number picker (a change saves `desired_servings` and reloads);
  - tabs Ingredients / Preparation. Ingredients are grouped by ingredient group, and by product group when that setting is on. Each shows amount (or the variable amount text), stock status, costs, kcal and note;
  - included recipes appear as extra tabs in the panel header.
- With the side-by-side setting off, selecting a recipe opens `/recipes?embedded&recipe=<id>#fullscreen` in a large dialog.

## Query parameters
- `recipe=<id>`: the selected recipe (read by the server; default is the first recipe by name).
- `tab=gallery`, `search=<text>`, `status=<Xenoughinstock|enoughinstockwithshoppinglist|notenoughinstock>`. Search and status are written back to the URL.
- `embedded` hides the app shell; the hash `#fullscreen` opens the panel full screen.

## Dialogs
- "Add meal plan entry" (`#add-to-mealplan-modal`): Day (required), Recipe, Servings (default 1), Section. Saves via `POST objects/meal_plan`, toast "Successfully added the recipe to the meal plan".
- Yes/No confirms: delete recipe; consume (warns that ingredients marked "only check if any amount is in stock" are ignored); put missing products on the shopping list (lists the missing products with checkboxes to leave some out).
- Product card dialog when an ingredient is clicked.

## API used
- `DELETE objects/recipes/{id}`, `POST recipes/{id}/copy` (then opens the copy), `POST recipes/{id}/consume`, `POST recipes/{id}/add-not-fulfilled-products-to-shoppinglist` (`excludedProductIds`), `PUT objects/recipes/{id}` (desired servings).

## User settings read
- `recipes_show_list_side_by_side` (default on), `recipes_show_ingredient_checkbox` (default off; adds a "Mark this item as done" button per ingredient that strikes it through, not saved), `recipe_ingredients_group_by_product_group` (default off), `stock_decimal_places_amounts`.

## Keyboard
- Enter in the meal plan dialog saves. Escape closes the last open dialog (global, see `../README.md`).
