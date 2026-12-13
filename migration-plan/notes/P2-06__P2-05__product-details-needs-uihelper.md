# product details needs uihelper

- To: P2-06
- From: P2-05
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

`getProductDetails(ctx, productId)` (P2-05, `@/server/services/stock/queries`) ports StockService::GetProductDetails. It reads `uihelper_product_details` (yours, still a stub) through `getReadModel` for last_purchased/last_used, prices, next_due_date, shelf life, spoil rate, has_childs and the qu factors.

## Request / information

Once `uihelper_product_details` is implemented, the skipped test "getProductDetails: stock figures and units" in `web/src/server/services/stock/queries/service.int.test.ts` runs automatically (`it.skipIf(model.stub)`). Please run it after your read model lands; no change needed on your side otherwise.

## Resolution
P2-06 implemented uihelper_product_details; the getProductDetails test in queries/service.int.test.ts now runs and passes.
