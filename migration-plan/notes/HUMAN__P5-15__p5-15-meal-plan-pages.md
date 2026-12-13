# Meal plan pages: custom grid, drag & drop, navigation targets

- To: HUMAN
- From: P5-15 (agent-1855)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Context: P5-15 re-implements /mealplan, /mealplansections and /mealplansection/{id}. Legacy uses FullCalendar 3 (one calendar per section) and opens other pages in iframe dialogs.

Decision:
- Week/day grid is a plain CSS grid (no FullCalendar): one row per section with entries in the loaded range (start ± days), one unnamed row when there are none; one column per day. Week starts on MEAL_PLAN_FIRST_DAY_OF_WEEK (-1 = today), else CALENDAR_FIRST_DAY_OF_WEEK, else Sunday (P2-12 mealPlanFirstDayOfWeek). Below 768 px the day view is used, like legacy.
- Navigation links write `start` = first shown day (and `days=0` for the day view), like legacy's UpdateUriParam; "Today" links to today's date.
- Drag & drop of entries to another day/section (PUT day + section_id) is new; legacy has none, the WP task asked for it.
- Clicking a recipe sets desired_servings (legacy) and navigates to /recipes?recipe=<id> instead of a fullscreen iframe dialog.
- Product "Add to shopping list" navigates to /shoppinglistitem/new?updateexistingproduct&list=1&product=..&amount=.. instead of an iframe dialog.
- Product name is not clickable: the product card (P4-07) is not merged yet.
- Week "Consume" does not try to mark an entry done (legacy PUTs objects/meal_plan/undefined and shows an error); week "Put missing products on shopping list" does not PUT desired_servings (legacy sends an empty body).
- Section form: Enter saves (legacy bug: Enter did nothing because of a wrong button id).
- Legacy quirks kept: delete without confirmation; product entries store the amount in the stock unit with the chosen unit as product_qu_id; recipe card shows the shadow recipe's total costs as "per serving"; week costs come from the Monday-based week recipe of `start`.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
