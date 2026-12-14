# P5-14 · Pages: recipe form, ingredient form, recipe settings

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | B2 |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-08](P3-08-api-recipes.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P2-18](P2-18-files-image-processing.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-09](P4-09-charts-rich-text.md) |
| Unblocks | [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Ignore userfields.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/recipe/[recipeId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/recipe/[recipeId]/pos/[recipePosId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/recipessettings/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/recipe-form/**`
- `web/tests/e2e/recipe-form.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-14
- `views/recipeform.blade.php`
- `views/recipeposform.blade.php`
- `views/recipessettings.blade.php`
- `public/viewjs/recipeform.js`
- `public/viewjs/recipeposform.js`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [x] Recipe form (picture, rich text preparation, servings, produced product, nestings, ingredients table), ingredient form (amount/QU, only check single unit, variable amount, price factor, ingredient group, round up), recipe settings.
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/recipe-form/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/recipe-form.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /recipe/{recipeId}` -> `(app)/recipe/[recipeId]/page.tsx` (legacy view `recipeform`)
- [x] `GET /recipe/{recipeId}/pos/{recipePosId}` -> `(app)/recipe/[recipeId]/pos/[recipePosId]/page.tsx` (legacy view `recipeposform`)
- [x] `GET /recipessettings` -> `(app)/recipessettings/page.tsx` (legacy view `recipessettings`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists** (`web/src/features/recipe-form/`)
- Pages: `(app)/recipe/[recipeId]/page.tsx` (`new` = create), `(app)/recipe/[recipeId]/pos/[recipePosId]/page.tsx` (`new` = add ingredient), `(app)/recipessettings/page.tsx`.
- `server/load.ts`: `parseRecipeArgument`, `loadRecipeFormData(ctx, id|"new")` (recipe, products, normal recipes, ingredient rows with display amounts, nestings), `loadIngredientFormData(ctx, recipeId, posId|"new")` (active products in create mode, all units, resolved conversions, STOCK / price tracking flags). `load.int.test.ts` on edge.
- `values.ts` (pure): `initialRecipeValues`, `recipeRequestBody`, `recipeSaveTarget`, `ingredientListAmount` (legacy amount column: stock amount × resolved factor qu_id_stock→qu_id unless any-unit), `initialIngredientValues`, `ingredientRequestBody`. `picture.ts`: recipepictures plan/upload/delete. `api.ts`: `saveObject`/`deleteObject` for recipes, recipes_pos, recipes_nestings.
- Components: `recipe-form.tsx` (Name, Servings, not_check_shoppinglist, Produces product picker without workflows, Preparation rich text, Save & continue / Save & return to recipes), `recipe-sub-tables.tsx` (Ingredients list grouped by ingredient group, Show notes dialog, Included recipes + "Add/Edit included recipe" dialog, Grocycode image + Download), `recipe-picture.tsx`, `ingredient-form.tsx`, `recipes-settings-form.tsx` (three auto-saving switches, OK → /recipes).
- e2e `web/tests/e2e/recipe-form.spec.ts` (5 tests, edge + real login, all pass).

**Decisions**: `p5-14-ingredient-form-as-page` (page instead of iframe dialog; recipe form PUT before ingredient/include changes when dirty; Enter saves; notes dialog; picture edit-only; foreign ingredient id 404), `p5-14-ingredient-fulfillment-default` (create mode takes the product's not_check_stock_fulfillment_for_recipes; legacy bug never did).

**Dropped (ADR-011)**: userfields, "Print on label printer".

**Tips**
- e2e: wait for the initial focus (`#display_amount` / `#product_id` / Name) before typing, otherwise hydration resets the filled values.
- The ingredient form has no `?embedded` dialog mode; P8 journeys should navigate `/recipe/{id}` → Add → `/recipe/{id}/pos/new` → Save → back.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-3b4d · Recipe form (picture, rich text, servings, produced product, ingredients, included recipes, grocycode), ingredient form, recipes settings; loader int tests, values/picture unit tests, 5 Playwright smoke tests
