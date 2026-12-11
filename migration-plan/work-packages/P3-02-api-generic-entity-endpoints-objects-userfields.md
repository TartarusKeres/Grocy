# P3-02 · API: generic entity endpoints (/objects, /userfields)

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | L (one to two sessions - split if it grows, PROTOCOL section 8) |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P2-02](P2-02-userfields-user-entities-user-objects.md), [P1-07](P1-07-generic-query-engine-legacy-query-order-limit-of.md) |
| Unblocks | [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-05](P4-05-entity-pickers-location-shopping-location-recipe.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-08](P4-08-userfields-form-display-components.md), [P5-03](P5-03-pages-userfields-user-entities-user-objects.md), [P5-04](P5-04-pages-locations-shopping-locations-product-group.md), [P5-05](P5-05-pages-products-list-product-barcode-form.md), [P5-06](P5-06-page-product-form.md), [P5-13](P5-13-page-recipes-overview.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md), [P5-15](P5-15-pages-meal-plan-sections.md), [P5-16](P5-16-pages-chores-overview-tracking-journal-list-form.md), [P5-17](P5-17-pages-batteries-overview-tracking-journal-list-f.md), [P5-18](P5-18-pages-tasks-task-form-categories-settings.md), [P5-19](P5-19-pages-equipment.md), [P8-01](P8-01-full-api-compatibility-verification.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The most used part of the API by third-party clients.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/objects/**`
- `oracle/golden/objects/**`
- `web/src/app/api/objects/[entity]/[objectId]/route.ts`
- `web/src/app/api/objects/[entity]/route.ts`
- `web/src/app/api/userfields/[entity]/[objectId]/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-02
- `controllers/Api/GenericEntityApiController.php`
- `controllers/Api/BaseApiController.php`

## Tasks

- [ ] List/get/add/edit/delete with exposure rules, permission mapping per entity (shopping list, recipes, meal plan, equipment, api_keys, default MASTER_DATA_EDIT), userfields embedded in list/get responses, `created_object_id` response, `stock` entity userfields keyed by `stock_id`, auto shopping-list add on product create/edit.
- [ ] Views exposed as entities are served via their read models + in-memory query executor.
- [ ] Scenarios for representative entities (full entity matrix is P3-12).

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/objects/{entity}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/objects/{entity}/{objectId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/objects/{entity}` (ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `PUT /api/objects/{entity}/{objectId}` (ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `DELETE /api/objects/{entity}/{objectId}` (ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_DELETE) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/userfields/{entity}/{objectId}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `PUT /api/userfields/{entity}/{objectId}` (MASTER_DATA_EDIT) - scenario + golden recorded against PHP, verified against Next.js

## Out of scope

- Entity matrix (P3-12)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
