# P5-04 · Pages: locations, shopping locations, product groups, quantity units, conversions

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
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

- [x] CRUD list/edit pages for locations (freezer flag), shopping locations, product groups, quantity units (plural forms, conversions sub-table), QU conversion form, resolved conversions page, QU plural testing page.
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/master-data/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/master-data.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /quantityunits` -> `(app)/quantityunits/page.tsx` (legacy view `quantityunits`)
- [x] `GET /quantityunit/{quantityunitId}` -> `(app)/quantityunit/[quantityunitId]/page.tsx` (legacy view `quantityunitform`)
- [x] `GET /quantityunitconversion/{quConversionId}` -> `(app)/quantityunitconversion/[quConversionId]/page.tsx` (legacy view `quantityunitconversionform`)
- [x] `GET /productgroups` -> `(app)/productgroups/page.tsx` (legacy view `productgroups`)
- [x] `GET /productgroup/{productGroupId}` -> `(app)/productgroup/[productGroupId]/page.tsx` (legacy view `productgroupform`)
- [x] `GET /locations` -> `(app)/locations/page.tsx` (legacy view `locations`)
- [x] `GET /location/{locationId}` -> `(app)/location/[locationId]/page.tsx` (legacy view `locationform`)
- [x] `GET /quantityunitpluraltesting` -> `(app)/quantityunitpluraltesting/page.tsx` (legacy view `quantityunitpluraltesting`)
- [x] `GET /quantityunitconversionsresolved` -> `(app)/quantityunitconversionsresolved/page.tsx` (legacy view `quantityunitconversionsresolved`)
- [x] `GET /shoppinglocations` -> `(app)/shoppinglocations/page.tsx` (legacy view `shoppinglocations`)
- [x] `GET /shoppinglocation/{shoppingLocationId}` -> `(app)/shoppinglocation/[shoppingLocationId]/page.tsx` (legacy view `shoppinglocationform`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists** (feature code in `web/src/features/master-data/`):
- `server/loaders.ts` (server-only): `loadSimpleEntityList(ctx, "locations"|"shopping_locations"|"product_groups", includeDisabled)` (product groups carry `product_count` of active products), `loadSimpleEntity`, `loadQuantityUnits(ctx, includeDisabled)`, `loadQuantityUnit`, `loadDefaultConversions(ctx, quId)` (raw: `product_id ''` is not NULL), `loadConversion`, `loadProductRef`, `loadResolvedConversions(ctx, productId|null)` (reads the cache table), `parseObjectId("new"|id)`.
- `api.ts` (client): `saveObject(entity, id|null, body) -> id`, `deleteObject(entity, id)` over the typed `/api/objects` client.
- `components/master-data-list.tsx`: generic `MasterDataList` (ListPage + Search/"Show disabled" (reloads with `?include_disabled`)/Clear filter + DataTable, Edit/Delete row actions, muted disabled rows, dialog or page editing). Reuse it for other master data lists.
- `simple-entity-form.tsx` (`SimpleEntityEditPage`, `SimpleEntityEditDialog`), `simple-entity-list.tsx`, `quantity-unit-list.tsx`, `quantity-unit-form.tsx` (Save & continue / Save & return, Default conversions table with dialog add/edit/delete), `qu-conversion-form.tsx` (`QuConversionEditPage`, `QuConversionEditDialog`, `conversionSentence`, `defaultMinAmount`), `qu-conversions-resolved.tsx`, `qu-plural-testing.tsx`.
- `entities.ts`: `SIMPLE_ENTITIES` config (titles, table ids, paths, confirm texts), `effectiveSearch` ("all" clears), `byNameNoCase`.
- All 11 route `page.tsx` files are thin Server Components: `getPageRequestContext()` + loader + client component; unknown ids 404.

**Tests**: `master-data.test.ts` (helpers), `server/loaders.int.test.ts` (edge fixture), e2e `web/tests/e2e/master-data.spec.ts` (10 smoke tests, all pages; passes with `GROCY_DISABLE_AUTH=1` and a local replica-set mongod; uses `useLogin` otherwise, which needs P5-01's login page).

**Decisions**: `p5-04-master-data-page-flows` (dialog editing instead of iframes, product group page returns to list, QU form Enter saves, conversion page return targets, delete errors toast, resolved page reads the cache table, unknown product 404).

**Deviations**: no `?embedded` handling (no iframes); plural forms textarea / "Test plural forms" hidden (English); Product count column has a "Products" link button to `/products?product-group={id}`.

**Tips for dependants**:
- P5-06 (product form): open `QuConversionEditDialog` with `product={id,name,qu_id_stock}` and `units` (active units) for product overrides; `onClose(saved)` then refresh.
- `/quantityunitconversionsresolved` is empty for defaults until P2-03 fills the cache with `product_id IS NULL` rows.
- E2E locally: start mongod with `--replSet rs0`, `replSetInitiate`, then `GROCY_DISABLE_AUTH=1 GROCY_MONGODB_URI=... mp e2e web/tests/e2e/master-data.spec.ts`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-8708 · P5-04: 11 master data pages (locations, stores, product groups, quantity units + default conversions, QU conversion form, resolved conversions, plural testing) on P4-11 templates; loaders, unit/int tests, 10 Playwright smoke tests; decision p5-04-master-data-page-flows
- 2026-12-13 · agent-8708 · P5-04: 11 master data pages (locations, stores, product groups, quantity units + default conversions, QU conversion form, resolved conversions, plural testing) on P4-11 templates; loaders, unit/int tests, 10 Playwright smoke tests; decision p5-04-master-data-page-flows
