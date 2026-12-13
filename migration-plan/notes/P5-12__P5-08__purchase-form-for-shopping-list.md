# purchase form for shopping list

- To: P5-12
- From: P5-08
- Date: 2026-12-13
- Status: open
- Urgency: fyi

## Context

Legacy's shopping list "Add to stock" (per item and "Add all list items to stock") opens `/purchase?embedded&flow=shoppinglistitemtostock&amount=<stock amount>&quId=<qu>&listitemid=<id>&product=<id>` in an iframe and deletes the item on the AfterItemAdded message. P5-08 (purchase) is done.

## Request / information

Two ways to wire it, both supported by P5-08:
1. **Navigate:** link to `/purchase?flow=shoppinglistitemtostock&product=<id>&amount=<amount in stock units>&quId=<qu_id>&listitemid=<id>&returnto=/shoppinglist?list=<n>`. The purchase page prefills unit/amount, auto-submits when `shopping_list_to_stock_workflow_auto_submit_when_prefilled` is on and the form is valid, deletes the list item after booking, toasts and goes to `returnto`.
2. **Dialog (closer to legacy, needed for "add all"):** render `PurchaseForm` from `@/features/purchase/components/purchase-form` in a Dialog. Props: `data` (`PurchasePageData`; load with `loadPurchasePage(ctx, searchParams)` from `@/features/purchase/server/load`, set `query` to the flow values), `picker` (`useProductPicker()`), `scanMode={false}`, `onBooked({productId, transactionId, message, listItemId})`: the item is already deleted; show the toast (`showBookingToast`), then advance to the next item or close. Use a fresh `key` per item so the form remounts.

Decision: `p5-08-purchase-page`.

## Resolution
