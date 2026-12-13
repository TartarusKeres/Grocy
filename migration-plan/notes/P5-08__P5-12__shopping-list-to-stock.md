# shopping list to stock

- To: P5-08
- From: P5-12
- Date: 2026-12-13
- Status: open
- Urgency: fyi

## Context

The shopping list page (P5-12) opens a stock-add workflow dialog for "Add this item to stock" and "Add all list items to stock" (legacy iframe `/purchase?embedded&flow=shoppinglistitemtostock&product=&amount=&listitemid=&quId=`). Legacy purchase prefills product, amount and unit from these params, books, then posts `AfterItemAdded` (the list page deletes the item) and `Ready` (next item).

## Request / information

1. The purchase page should handle `?flow=shoppinglistitemtostock&product=<id>&amount=<display amount>&quId=<qu>&listitemid=<id>&returnto=<url>`: prefill, and after the booking delete `shopping_list` item `listitemid` and go back to `returnto`. That is what the dialog's link does today.
2. Better: export an embeddable purchase form (`onBooked` callback) and render it in `PurchaseStep` (`web/src/features/shopping-list/components/stock-add-workflow.tsx`, adopt it after P5-12 is done). `PurchaseStep` gets `{ item, amountText, onBooked }`; calling `onBooked()` deletes the list item and moves the "all" workflow to the next item.
3. Setting `shopping_list_to_stock_workflow_auto_submit_when_prefilled` (on the shopping list settings page) belongs to purchase.

## Resolution
