# Purchase page: embedded mode, shopping list flow, dropped label printing

- To: HUMAN
- From: P5-08 (agent-8223)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- No iframes: `PurchaseForm` (features/purchase/components/purchase-form.tsx) is exported for host dialogs with an `onBooked({productId, transactionId, message, listItemId})` callback that replaces legacy's postMessage (ProductChanged / AfterItemAdded / ShowSuccessMessage / CloseLastModal). `/purchase?embedded` renders without the scan mode toggle and product card, and scan mode is off (legacy).
- `flow=shoppinglistitemtostock` with `listitemid`: the page itself deletes the shopping list item after a successful purchase (legacy: the parent shopping list page did it on AfterItemAdded) and then follows `returnto` (local paths only) if given; otherwise it toasts and resets like the standalone page.
- Stock entry label select and label printer webhooks dropped (ADR-011), userfields dropped.
- Price rounding follows legacy toFixed: unit price = (price*factor).toFixed(input decimals), total price divided by amount (minus tare) afterwards; empty price posts 0.
- The "This is due earlier than already in stock items" warning compares with next_due_date from the details loaded at submit time (legacy: at product selection); same value unless stock changed in between.
- Quantity unit conversions are loaded server-side (all rows, like legacy `Grocy.QuantityUnitConversionsResolved`).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
