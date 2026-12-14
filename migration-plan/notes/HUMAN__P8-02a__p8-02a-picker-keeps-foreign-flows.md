# Product picker strips only its own flow parameter

- To: HUMAN
- From: P8-02a (agent-4908)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
The P8-02a journey "shopping list → purchase from list" found that the product picker removed every `flow` query parameter on mount (`withoutFlowParams` + `router.replace`). On `/purchase?flow=shoppinglistitemtostock&…` that re-rendered the server page without the flow, so the booked list item was not deleted and the page did not return to the list.

Legacy `ProductPicker.FinishFlow` removes `flow`/`barcode`/`product-name` only when finishing one of the picker's own workflows; `purchase.js` keeps reading `flow=shoppinglistitemtostock`. So `withoutFlowParams` now deletes `flow` only when it is a picker flow (`FLOW` values), and the picker calls `router.replace` only when that actually changes the URL.

Also observed (legacy parity, no change): after stock compaction every entry of a product can share one stock_id; undoing a positive inventory correction (or a purchase) then deletes all entries with that stock_id. Checked on the oracle (edge): same result.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
