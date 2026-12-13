# P2-09 · Shopping lists (+ API, merged P3-07)

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md) |
| Unblocks | [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P2-11](P2-11-recipes-operations.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md), [P8-04a](P8-04a-security-smoke-review-base.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Shopping list operations and read models.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Thermal printing of the shopping list is dropped.
- Merged scope: P3-07 (shopping-list API). Its Owns are listed below and its tasks apply, with integration tests instead of golden files.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/shopping-list/**`
- `web/src/server/readmodels/shopping_lists_view.ts`
- `web/src/server/readmodels/uihelper_shopping_list.ts`
- `web/src/server/hooks/shopping_list/shopping_list_defaults_INS.ts`
- `web/src/server/hooks/shopping_list/shopping_list_defaults_UPD.ts`
- `web/src/server/hooks/shopping_lists/remove_items_from_deleted_shopping_list.ts`

Merged from [P3-07](P3-07-api-shopping-list.md) (ADR-011):

- `web/src/app/api/stock/shoppinglist/add-expired-products/route.ts`
- `web/src/app/api/stock/shoppinglist/add-missing-products/route.ts`
- `web/src/app/api/stock/shoppinglist/add-overdue-products/route.ts`
- `web/src/app/api/stock/shoppinglist/add-product/route.ts`
- `web/src/app/api/stock/shoppinglist/clear/route.ts`
- `web/src/app/api/stock/shoppinglist/copy/route.ts`
- `web/src/app/api/stock/shoppinglist/remove-product/route.ts`
- `web/src/server/objects/index.ts` (adopted from P3-02: P3-02 note: wire the products auto-add to the shopping list (AddMissingProductsToShoppingList))
- `web/src/app/api/objects/[entity]/route.int.test.ts` (adopted from P3-02: P3-02 note: wire the products auto-add to the shopping list (AddMissingProductsToShoppingList))
- `web/src/app/api/objects/[entity]/[objectId]/route.int.test.ts` (adopted from nobody: P3-02 note: wire the products auto-add to the shopping list (AddMissingProductsToShoppingList))
- `web/src/app/api/stock/shoppinglist/**/route.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/hooks/shopping_list/shopping_list_defaults_INS.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/hooks/shopping_list/shopping_list_defaults_UPD.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/hooks/shopping_lists/remove_items_from_deleted_shopping_list.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/shopping_lists_view.int.test.ts` (adopted from nobody: tests next to owned files)
- `web/src/server/readmodels/uihelper_shopping_list.int.test.ts` (adopted from nobody: tests next to owned files)

## Read first

- [P3-07](P3-07-api-shopping-list.md) Goal and Tasks (merged scope)
- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-09
- `services/StockService.php (shopping list methods, GetShoppinglistInPrintableStrings)`
- `controllers/StockController.php (ShoppingList)`

## Tasks

- [ ] Add missing / overdue / expired products, add/remove product (QU conversion aware), copy list, clear list (done only), printable strings for thermal printing (localized). _(not applicable: ADR-011)_

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `shopping_lists_view` (6 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `uihelper_shopping_list` (31 SQL lines, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [x] `shopping_list.shopping_list_defaults_INS` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [x] `shopping_list.shopping_list_defaults_UPD` (AFTER UPDATE, fire order 1/1) -> trigger-parity test
- [x] `shopping_lists.remove_items_from_deleted_shopping_list` (AFTER DELETE, fire order 1/1) -> trigger-parity test

## Out of scope

- Thermal printing transport (P2-20)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists**
- `web/src/server/services/shopping-list/` (barrel `@/server/services/shopping-list`): `addMissingProductsToShoppingList(ctx, listId=1)`, `addOverdueProductsToShoppingList`, `addExpiredProductsToShoppingList`, `addProductToShoppingList(ctx, { productId, amount?, quId?, note?, listId? })`, `removeProductFromShoppingList(ctx, productId, amount=1, listId=1)`, `clearShoppingList(ctx, listId=1, doneOnly=false)`, `copyShoppingList(ctx, listId)` → new id. Each runs in `withTransaction`; errors are `GrocyError` with legacy texts (`SHOPPING_LIST_NOT_FOUND`, `PRODUCT_NOT_FOUND`). Also `phpBool`, `minimumAmount`, `computeShoppingListsView`, `computeUihelperShoppingList`, `applyShoppingListDefaults` (hook body).
- `api.ts`: body helpers `numericField`, `nonEmptyField`, `booleanField`, `asGenericError`; `testing.ts`: `items(ctx, listId?)` + request helpers for route tests.
- Read models `shopping_lists_view`, `uihelper_shopping_list` (parity on empty/demo/edge). Hooks `shopping_list_defaults_INS/UPD`, `remove_items_from_deleted_shopping_list` (trigger-parity tests).
- 7 routes `/api/stock/shoppinglist/*` with route.int.test.ts each (happy path, validation, unknown list, 403).
- `/api/objects` (adopted `server/objects/index.ts`): products create/edit run the auto-add when `shopping_list_auto_add_below_min_stock_amount` is on (resolves note from P3-02); tests in `app/api/objects/[entity]/route.int.test.ts`.

**Decisions**: `p2-09-shopping-list-quirks` (legacy any-list lookups, note overwrite, GetDueProducts(-1), auto-add rolls back with the write). Checked on the edge oracle: overdue/expired/add/remove/copy results match.

**Deviations**: thermal printing strings dropped (ADR-011). Endpoints without a JSON body answer 400 "Bad Content-Type" (P1-08 body parser); the UI must send `{}`.

**Tips for dependants**
- Shopping list page (P5): list rows = `uihelper_shopping_list` read model; list picker = `shopping_lists_view`. Item CRUD goes through `/api/objects/shopping_list` (hooks default qu_id and amount).
- Stock bookings that should drop items from the list call `removeProductFromShoppingList`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-3722 · Shopping list service, 2 read models, 3 hooks, 7 shopping list API routes, /objects products auto-add
- 2026-12-13 · agent-3722 · Shopping list service, 2 read models, 3 hooks, 7 shopping list API routes, /objects products auto-add
