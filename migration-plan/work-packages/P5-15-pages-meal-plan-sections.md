# P5-15 · Pages: meal plan & sections

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | B2 |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-08](P3-08-api-recipes.md), [P4-05](P4-05-entity-pickers-location-shopping-location-recipe.md) |
| Unblocks | [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Ignore userfields and calendar references.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/mealplan/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/mealplansection/[sectionId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/mealplansections/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/meal-plan/**`
- `web/tests/e2e/meal-plan.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-15
- `controllers/RecipesController.php (MealPlan, sections)`
- `views/mealplan.blade.php`
- `public/viewjs/mealplan.js (1061 lines)`
- `views/mealplansection*.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Week view with sections (FullCalendar v6 or custom grid), add recipe/product/note entries, done toggle, consume, servings, drag & drop moves, week navigation with configurable first day (-1 = today), sections CRUD. _(not applicable: ADR-011)_
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/meal-plan/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/meal-plan.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /mealplan` -> `(app)/mealplan/page.tsx` (legacy view `mealplan`)
- [x] `GET /mealplansections` -> `(app)/mealplansections/page.tsx` (legacy view `mealplansections`)
- [x] `GET /mealplansection/{sectionId}` -> `(app)/mealplansection/[sectionId]/page.tsx` (legacy view `mealplansectionform`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists** (`web/src/features/meal-plan/`)
- Pages: `(app)/mealplan/page.tsx` (week/day grid), `(app)/mealplansections/page.tsx` (list, add/edit in a dialog, delete with confirm), `(app)/mealplansection/[sectionId]/page.tsx` (`new` = create; edit returns to the list).
- `server/meal-plan.ts`: `loadMealPlanPage(ctx, { start, days })` on top of P2-12's `getMealPlanPageData`: entry views (recipe with its shadow recipe's resolved costs/calories/need_fulfilled, product details, notes), day summaries (mealplan-day recipes), week summary, recipes/products (products_view) for the pickers, format options, first day of week.
- `server/sections.ts`: section loaders (`id > 0` list by sort_number, single row, `parseSectionId`).
- `components/meal-plan-page.tsx` (grid, header, week costs, navigation, drag & drop), `entry-card.tsx`, `entry-dialogs.tsx` (recipe / note / product / copy day), `sections-list.tsx`, `section-form.tsx` (page + dialog).
- `api.ts`: typed-client writes (objects meal_plan / meal_plan_sections / recipes, recipe consume + add-not-fulfilled, product consume, transaction undo, copyDay).
- `week.ts` (pure week math, titles, hrefs), `sections.ts` (`bySortNumber`, `DEFAULT_SECTION_ID`), `types.ts`.
- Tests: `meal-plan.test.ts` (week helpers, sort order); e2e `web/tests/e2e/meal-plan.spec.ts` (5 tests: week view + navigation, add note/done/delete, add recipe with base servings, add section in dialog, edit section). Run with `GROCY_DISABLE_AUTH=1` until P5-01's login page is merged.

**Decisions**: `p5-15-meal-plan-pages` (custom grid instead of FullCalendar, drag & drop is new, recipe click goes to /recipes?recipe=id, shopping list item page instead of iframe dialog, product name not clickable until P4-07, Enter saves the section form, legacy quirks kept).

**Deviations**: see the decision. Pictures use `/api/files/{recipepictures|productpictures}/…` (P3-11) and hide themselves while that 404s.

**Tips for dependants**
- P4-07 (product card): make the product name in `entry-card.tsx` open the card.
- P5-13 (recipes): the meal plan links to `/recipes?recipe=<id>` after setting `desired_servings`.
- Meal plan writes need P2-12's hooks (internal recipes); stub hooks reject every meal_plan write.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-1855 · Meal plan week/day page (custom grid, entry dialogs, consume, shopping list, copy day, drag & drop), meal plan sections list and form, e2e smoke
