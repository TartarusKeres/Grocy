# P3-02 · API: generic entity endpoints (/objects)

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P1-07](P1-07-generic-query-engine-legacy-query-order-limit-of.md) |
| Unblocks | [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-05](P4-05-entity-pickers-location-shopping-location-recipe.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P5-04](P5-04-pages-locations-shopping-locations-product-group.md), [P5-05](P5-05-pages-products-list-product-barcode-form.md), [P5-06](P5-06-page-product-form.md), [P5-13](P5-13-page-recipes-overview.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md), [P5-15](P5-15-pages-meal-plan-sections.md), [P5-16](P5-16-pages-chores-overview-tracking-journal-list-form.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04a](P8-04a-security-smoke-review-base.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The most used part of the API by third-party clients.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- `/api/objects` only. `/api/userfields/**` is dropped (its stub gets the dropped marker), and no userfields are embedded in responses.
- Dropped entities are not exposed. No P3-12 matrix. Integration tests instead of scenarios + golden files; `oracle/scenarios/objects/**` and `oracle/golden/objects/**` stay empty.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/objects/**`
- `oracle/golden/objects/**`
- `web/src/app/api/objects/[entity]/[objectId]/route.ts`
- `web/src/app/api/objects/[entity]/route.ts`
- `web/src/app/api/userfields/[entity]/[objectId]/route.ts`
- `web/src/lib/not-implemented.ts` (adopted from P1-02: Its doc example names 'Not implemented (WP P3-02)', which trips P3-02's stub-marker DoD grep; replace the example id with a placeholder)
- `web/src/server/objects/**` (adopted from nobody: New generic /api/objects service (listing, get, add, edit, delete, per-entity permissions, query[] parsing) shared by the two P3-02 route files; route files cannot export helpers)
- `web/src/app/api/objects/[entity]/route.int.test.ts` (adopted from nobody: Integration test next to the /api/objects route (conventions: route.int.test.ts))

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-02
- `controllers/Api/GenericEntityApiController.php`
- `controllers/Api/BaseApiController.php`

## Tasks

- [ ] List/get/add/edit/delete with exposure rules, permission mapping per entity (shopping list, recipes, meal plan, equipment, api_keys, default MASTER_DATA_EDIT), userfields embedded in list/get responses, `created_object_id` response, `stock` entity userfields keyed by `stock_id`, auto shopping-list add on product create/edit. _(not applicable: ADR-011)_
- [x] Views exposed as entities are served via their read models + in-memory query executor.
- [x] Scenarios for representative entities (full entity matrix is P3-12).

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/objects/{entity}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/objects/{entity}/{objectId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/objects/{entity}` (ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `PUT /api/objects/{entity}/{objectId}` (ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `DELETE /api/objects/{entity}/{objectId}` (ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_DELETE) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/userfields/{entity}/{objectId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `PUT /api/userfields/{entity}/{objectId}` (MASTER_DATA_EDIT) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_

## Out of scope

- Entity matrix (P3-12)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists**
- `web/src/server/objects/index.ts` (`@/server/objects`): `listObjects(ctx, entity, ast)`, `getObject(ctx, entity, objectId)`, `addObject(ctx, entity, body) -> id`, `editObject(...)`, `deleteObject(...)`, `parseObjectsQuery(URLSearchParams) -> QueryAst`, `parseCondition`, `writePermission(entity, action)`, `ObjectsError` (HttpError), message constants.
- Routes: `app/api/objects/[entity]/route.ts` (GET, POST) and `[objectId]/route.ts` (GET, PUT, DELETE) are thin adapters. `app/api/userfields/[entity]/[objectId]/route.ts` is dropped (ADR-011) and answers the generic 404.
- Tests: `app/api/objects/[entity]/route.int.test.ts` (edge fixture, mocks `@/server/auth/api-context` to inject a context with chosen permissions, fakes one view read model) and `server/objects/index.test.ts`.

**Behaviour**
- Permission per entity first (shopping_list(s) ADD/DELETE, recipes/recipes_pos/recipes_nestings RECIPES, meal_plan RECIPES_MEALPLAN, else MASTER_DATA_EDIT), then exposure (`exposure.ts`): 400 `Entity does not exist or is not exposed` (DELETE: `Invalid entity`).
- Tables: listing filters raw rows in memory with P1-07 (`applyInMemory`), `''` returned as null. Views: read model `query({ query })`; single view object via `where: { id }`. Stub read models answer 501 until their WP lands.
- GET missing object 404, PUT/DELETE missing 400 `Object not found`. Write `GrocyError`s (constraints, unknown column) become 400 with their message. Invalid query/sort order 500 like legacy.
- POST returns `{ created_object_id: <integer> }`; PUT/DELETE 204.

**Deviations / decisions**: `p3-02-objects-api` (in-memory table filtering, integer `created_object_id`, no `userfields` key, non-integer ids find nothing).

**Open**: the products shopping-list auto-add after POST/PUT is P2-09's (note `P2-09__P3-02__objects-auto-add-missing-products`).

**Tips for dependants**
- UI: call `/api/objects/{entity}` with `query[]=field<op>value`, `order=field:desc`, `limit`, `offset`; the typed client already serialises `query[]`.
- To test an API route end to end: `vi.mock("@/server/auth/api-context", () => ({ resolveApiRequestContext: () => Promise.resolve(fx.context({ permissions })) }))`, then import the route and call `GET(new Request(url), { params: Promise.resolve({...}) })`.
- Read-model WPs for exposed views (products_last_purchased, products_average_price, quantity_unit_conversions_resolved, recipes_pos_resolved, product_barcodes_view, stock_current_locations, uihelper_shopping_list) must honour `options.query` (QueryAst) and `options.where`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-5b04 · Implemented /api/objects list/get/add/edit/delete with per-entity permissions, query[] parsing, views via read models; userfields route dropped; integration tests
- 2026-12-13 · agent-5b04 · Implemented /api/objects list/get/add/edit/delete with per-entity permissions, query[] parsing, views via read models; userfields route dropped; integration tests
