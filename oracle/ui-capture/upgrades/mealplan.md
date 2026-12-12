# /mealplan

- Legacy: `RecipesController::MealPlan`
- Blade view: `views/mealplan.blade.php`
- View JS: `public/viewjs/mealplan.js` (FullCalendar agenda views)
- Release: B2 (owner P5-15). ADR-011: userfield and calendar references are ignored; the `/calendar` page is dropped, the meal plan stays.
- Source: code. Layout, entries, buttons and dialogs checked on the runner with `?start=2026-01-11`, the fixture week with entries. Screenshot: `screens/mealplan-start-2026-01-11.png`.

## Layout
- Title "Meal plan"; buttons Print (browser print) and Configure sections (→ `/mealplansections`).
- Header: date range, "Week costs: <amount>" (price tracking) with buttons Put missing products on shopping list and Consume all ingredients needed by this weeks recipes or products; view switch week / day, prev, today, next. Below 768 px: day view, prev / today / next only.
- Each day header: "+" (Add recipe) with a menu Add note, Add product, Copy this day; below it "<costs> / <kcal> kcal per day".
- One row per meal plan section that has entries in the loaded range. The section name (and its time) is written vertically. Empty sections get no row; with no entries at all there is one unnamed row.
- Entry cards:
  - Recipe: picture, name (click: sets the recipe's desired servings to the entry's servings, then opens it in a full-screen dialog), "<n> serving(s)", stock status, "<costs> / <kcal> kcal per serving", buttons Edit, Delete, Consume all ingredients needed by this recipe, Put missing products on shopping list, Mark this item as done / undone.
  - Product: picture, name (opens the product card), amount and unit, stock status, costs / kcal, Edit, Delete, "Consume <amount> of <product>" (disabled when not enough in stock), Add to shopping list (opens `/shoppinglistitem/new?embedded&updateexistingproduct&list=1&product=…` in a dialog; disabled when enough in stock), done / undone.
  - Note: text, Edit, Delete, done / undone.
  - Done entries are struck through.

## Dialogs
- Recipe entry (`#add-recipe-modal`, title "Add meal plan entry" or "Edit meal plan entry"): Day, Recipe (choosing one sets Servings to its base servings), Servings, Section.
- Note entry (`#add-note-modal`): Day, Note, Section.
- Product entry (`#add-product-modal`): Day, Product (camera scan), Amount and unit, Section.
- Copy day (`#copy-day-modal`, "Copy all meal plan entries of <day>"): target Day. Copies every entry of that day with `done` reset.
- Yes/No confirms for consume recipe and put missing products on shopping list. **Delete has no confirmation.**

## Behaviour
- Every save reloads the page. Consuming a recipe or product also marks the entry done; the product consume toast has an undo link (`stock/transactions/{id}/undo`).
- The shown range is written back to the URL (`start`, and `days=0` for the day view); changing week or view reloads the page.

## Query parameters
- `start=<YYYY-MM-DD>`: server loads entries from start −6 to +6 days; the calendar opens on that date. Default today.
- `days=<n>`: server range (default 6); `days=0` also selects the day view.

## Legacy quirks
- Week costs come from the internal week recipe named by `strftime('%Y-%W', start)`, a Monday-based week. The calendar shows Sunday to Saturday (locale default; `MEAL_PLAN_FIRST_DAY_OF_WEEK` is empty), and navigation sets `start` to that Sunday. So the costs belong to the Monday–Sunday week that ends on the first shown day. Demo, same displayed week: `start=2026-01-15` shows $60.05, `start=2026-01-11` shows $4.18.
- The Enter handler for `#servings` targets a field that does not exist (it is `recipe_servings`). The note dialog has no Enter handler.

## API used
- `objects/meal_plan` POST, PUT, DELETE; `GET objects/meal_plan?query[]=day=<day>` (copy day); `PUT objects/recipes/{id}` (desired servings); `POST recipes/{id}/consume`; `POST recipes/{id}/add-not-fulfilled-products-to-shoppinglist`; `POST stock/products/{id}/consume`.

## Keyboard
- Enter in the recipe and product dialogs saves.
