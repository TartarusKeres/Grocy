# P5-14 · Pages: recipe form, ingredient form, recipe settings

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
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

- [ ] Recipe form (picture, rich text preparation, servings, produced product, nestings, ingredients table), ingredient form (amount/QU, only check single unit, variable amount, price factor, ingredient group, round up), recipe settings.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/recipe-form/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/recipe-form.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /recipe/{recipeId}` -> `(app)/recipe/[recipeId]/page.tsx` (legacy view `recipeform`)
- [ ] `GET /recipe/{recipeId}/pos/{recipePosId}` -> `(app)/recipe/[recipeId]/pos/[recipePosId]/page.tsx` (legacy view `recipeposform`)
- [ ] `GET /recipessettings` -> `(app)/recipessettings/page.tsx` (legacy view `recipessettings`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
