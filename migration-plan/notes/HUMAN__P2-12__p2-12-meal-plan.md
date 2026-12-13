# Meal plan internal recipes: literal trigger port, SQLite date subset, page service shape

- To: HUMAN
- From: P2-12 (agent-eaee)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- The three meal_plan triggers are ported statement by statement through the hook repository (shared body in `services/meal-plan/internal-recipes.ts`), so nested hooks fire as in SQLite: the "'' → NULL" UPDATEs in create_internal_recipe fire update_internal_recipe; deleting internal recipes fires cascade_recipe_removal. Legacy quirks kept: changing an entry's day leaves the old `day#id` shadow recipe in place; GROUP BY order (SQLite sorter: NULL, numbers, text) decides the insert order of nestings/ingredients.
- STRFTIME('%Y-%W') / CAST AS TEXT are reimplemented in TS (`services/meal-plan/sql.ts`) for the formats grocy can store: YYYY-MM-DD[ |T]HH:MM[:SS[.fff]][Z|±HH:MM] with trailing spaces, bare HH:MM, Julian day numbers; anything else is NULL (verified against the oracle incl. leading-space/short-date NULL cases). Not supported: modifiers, 'now', unixepoch forms (meal_plan.day never holds them).
- Page service `getMealPlanPageData(ctx, {start, days})` ports RecipesController::MealPlan's own queries (events incl. product details, normal recipes, internal recipes + week recipe, recipes_resolved filtered to them, sections, used sections). products_view, quantity units and conversions are not duplicated: the page loads them from their read models. Negative `days` yields an empty span (legacy builds an invalid DATE modifier → NULL).
- First day of week: `mealPlanFirstDayOfWeek(settings, today)` follows viewjs/mealplan.js (meal plan setting, else calendar setting, -1 = today's weekday, 0 = Sunday).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
