# P5-13 · Page: recipes overview

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | B2 |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-08](P3-08-api-recipes.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P4-09](P4-09-charts-rich-text.md) |
| Unblocks | [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Ignore userfields.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/recipes/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/recipes/**`
- `web/tests/e2e/recipes.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-13
- `controllers/RecipesController.php (Overview)`
- `views/recipes.blade.php (685 lines)`
- `public/viewjs/recipes.js`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [x] List and gallery views, side-by-side detail, fulfillment indicators, servings scaling, ingredients (grouped, checkboxes option), consume, add missing to shopping list, add to meal plan, copy, print, nested recipes display, costs/calories.
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/recipes/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/recipes.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /recipes` -> `(app)/recipes/page.tsx` (legacy view `recipes`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists**
- Page `web/src/app/(app)/recipes/page.tsx` (`/recipes`): reads `recipe`, `search`, `status`, `tab` and renders `RecipesOverview`.
- `web/src/features/recipes/server/load.ts`: `loadRecipesOverview(ctx, recipeId|null)` (port of `RecipesController::Overview`: list rows with status/due score, selected recipe + included recipes with resolved ingredient lines, missing products, meal plan sections, settings, format options), `parseRecipeParam`, `recipePictureUrl`.
- `components/recipes-overview.tsx` (DetailPage: Search/Status/Clear filter, List/Gallery tabs with `recipes_last_tab_id`, row menu Add to meal plan / Delete / Copy / Download Recipe Grocycode), `components/recipe-panel.tsx` (included-recipe tabs, Consume, Put missing products on shopping list with exclude checkboxes, fullscreen `#fullscreen`, Print, kcal, costs, desired servings, Ingredients/Preparation, ingredient grouping + "Mark this item as done"; `ingredientLayout()` exported), `components/add-to-meal-plan-dialog.tsx` (reusable "Add meal plan entry" dialog), `status.ts` (status texts), `api.ts` (typed client writes).
- Tests: `server/load.int.test.ts` (edge: order, nesting amounts, grouping order, sub products, missing products), `status.test.ts`, e2e `web/tests/e2e/recipes.spec.ts` (select, shopping list, status filter, meal plan).

**Deviations / decisions**: `p5-13-recipes-overview` (link-based selection, dialog instead of iframe when side-by-side is off, mobile shows the list first, debounced desired servings, consume refreshes, product card slot, userfields and label printing dropped).

**Tips for dependants**
- P4-07 (product card): ingredient names in `recipe-panel.tsx` carry a "Slot: product card" comment where the dialog should open.
- P5-14 (meal plan) can reuse `AddToMealPlanDialog` or copy its schema.
- e2e: login page not on nextjs-migration at the time; the spec calls `useLogin` only without `GROCY_DISABLE_AUTH`. Run with `GROCY_DISABLE_AUTH=1` and an external mongod until P5-01 lands.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-7f5c · Recipes overview page: list/gallery, side-by-side panel with included recipes, consume, missing to shopping list, meal plan dialog, copy/delete, servings, fullscreen/print; loader int tests and e2e smoke
- 2026-12-13 · agent-7f5c · Recipes overview page: list/gallery, side-by-side panel with included recipes, consume, missing to shopping list, meal plan dialog, copy/delete, servings, fullscreen/print; loader int tests and e2e smoke
