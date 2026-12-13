# Shopping list pages: deviations from legacy

- To: HUMAN
- From: P5-12 (agent-657b)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Add-to-stock workflow: legacy embeds `/purchase?embedded&flow=shoppinglistitemtostock` in an iframe dialog and deletes the item on `AfterItemAdded`. P5-08 (purchase) is not done, so the workflow dialog (`features/shopping-list/components/stock-add-workflow.tsx`) has one named slot, `PurchaseStep`, which for now links to `/purchase?flow=shoppinglistitemtostock&product&amount&listitemid&quId&returnto`. "Add all list items to stock" steps through the product items with the counter and Skip. Note sent to P5-08.
- Barcodes column shows the barcode text instead of bwip-js images (hidden by default, like legacy).
- Clear list / Clear done items are header buttons; New/Edit/Delete/Copy/Print are in List actions (multiple-lists feature hides only the list entries, Print stays).
- The list form is a page plus a dialog from List actions; after saving both open `/shoppinglist?list=<id>` (legacy ShoppingListChanged).
- The settings page does not repeat the header toggles (they are in the header and user settings); the month-view calendar setting is dropped (ADR-011).
- Done toggle, delete and clear refresh the server data instead of restyling rows in place.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
