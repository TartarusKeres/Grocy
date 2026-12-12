# P5-04 · Pages: locations, shopping locations, product groups, quantity units, conversions

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P4-01](P4-01-datatable-component-replaces-datatables-net.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No userfield sections.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/location/[locationId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/locations/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/productgroup/[productGroupId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/productgroups/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/quantityunit/[quantityunitId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/quantityunitconversion/[quConversionId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/quantityunitconversionsresolved/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/quantityunitpluraltesting/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/quantityunits/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/shoppinglocation/[shoppingLocationId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/shoppinglocations/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/master-data/**`
- `web/tests/e2e/master-data.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-04
- `controllers/StockController.php (master data methods)`
- `views/locations.blade.php`
- `views/locationform.blade.php`
- `views/shoppinglocation*.blade.php`
- `views/productgroup*.blade.php`
- `views/quantityunit*.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] CRUD list/edit pages for locations (freezer flag), shopping locations, product groups, quantity units (plural forms, conversions sub-table), QU conversion form, resolved conversions page, QU plural testing page.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/master-data/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/master-data.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /quantityunits` -> `(app)/quantityunits/page.tsx` (legacy view `quantityunits`)
- [ ] `GET /quantityunit/{quantityunitId}` -> `(app)/quantityunit/[quantityunitId]/page.tsx` (legacy view `quantityunitform`)
- [ ] `GET /quantityunitconversion/{quConversionId}` -> `(app)/quantityunitconversion/[quConversionId]/page.tsx` (legacy view `quantityunitconversionform`)
- [ ] `GET /productgroups` -> `(app)/productgroups/page.tsx` (legacy view `productgroups`)
- [ ] `GET /productgroup/{productGroupId}` -> `(app)/productgroup/[productGroupId]/page.tsx` (legacy view `productgroupform`)
- [ ] `GET /locations` -> `(app)/locations/page.tsx` (legacy view `locations`)
- [ ] `GET /location/{locationId}` -> `(app)/location/[locationId]/page.tsx` (legacy view `locationform`)
- [ ] `GET /quantityunitpluraltesting` -> `(app)/quantityunitpluraltesting/page.tsx` (legacy view `quantityunitpluraltesting`)
- [ ] `GET /quantityunitconversionsresolved` -> `(app)/quantityunitconversionsresolved/page.tsx` (legacy view `quantityunitconversionsresolved`)
- [ ] `GET /shoppinglocations` -> `(app)/shoppinglocations/page.tsx` (legacy view `shoppinglocations`)
- [ ] `GET /shoppinglocation/{shoppingLocationId}` -> `(app)/shoppinglocation/[shoppingLocationId]/page.tsx` (legacy view `shoppinglocationform`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
