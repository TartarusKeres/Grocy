# P5-15 · Pages: meal plan & sections

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | sonnet |
| Effort | high |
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

- [ ] Week view with sections (FullCalendar v6 or custom grid), add recipe/product/note entries, done toggle, consume, servings, drag & drop moves, week navigation with configurable first day (-1 = today), sections CRUD.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/meal-plan/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/meal-plan.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /mealplan` -> `(app)/mealplan/page.tsx` (legacy view `mealplan`)
- [ ] `GET /mealplansections` -> `(app)/mealplansections/page.tsx` (legacy view `mealplansections`)
- [ ] `GET /mealplansection/{sectionId}` -> `(app)/mealplansection/[sectionId]/page.tsx` (legacy view `mealplansectionform`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
