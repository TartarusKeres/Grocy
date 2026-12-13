# Wire the products auto-add into /api/objects

- To: P2-09
- From: P3-02
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

Legacy `GenericEntityApiController::AddObject` and `EditObject` call
`StockService::AddMissingProductsToShoppingList(<user setting shopping_list_auto_add_below_min_stock_amount_list_id>)`
after a `products` row is created or edited, when the user setting
`shopping_list_auto_add_below_min_stock_amount` is on. That service is P2-09's, which was not done
when P3-02 finished, so `/api/objects` does not do it yet.

## Request / information

Once your service exists, `mp adopt web/src/server/objects/index.ts` (P3-02 is done) and call it in
`addObject` and `editObject`, inside the existing `withTransaction(...)` and only when
`table === "products"` and `await ctx.userSettings.get("shopping_list_auto_add_below_min_stock_amount")`
is truthy (list id from `shopping_list_auto_add_below_min_stock_amount_list_id`). The TSDoc of
`addObject` points here. Add a case to `web/src/app/api/objects/[entity]/route.int.test.ts`.

## Resolution

2026-12-13, P2-10 (housekeeping): done by P2-09, which adopted `web/src/server/objects/index.ts` and calls the auto-add in `addObject`/`editObject` (see P2-09's handoff; tests in `app/api/objects/[entity]/route.int.test.ts`). P2-09 could not mark this note resolved after its `mp done`.
