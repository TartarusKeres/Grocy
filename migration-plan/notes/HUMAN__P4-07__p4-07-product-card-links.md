# Product card: plain links instead of embedded iframe dialogs; format options as a prop

- To: HUMAN
- From: P4-07 (agent-89a4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy opens "Stock entries", "Stock journal" and "Add to shopping list" as `?embedded` iframe dialogs (show-as-dialog-link). The new card renders them as plain links to `/stockentries?product=<id>`, `/stockjournal?product=<id>` and `/shoppinglistitem/new?updateexistingproduct&list=1&product=<id>` (same query parameters, without `embedded`). Pages that want the dialog behaviour can wrap the card later; no iframe dialog infrastructure exists. The edit link keeps `returnto` (current pathname only, no query string).
Currency is not part of the client shell data, so the card takes `formatOptions` (from `getFormatOptions(ctx)` on the server page) as a required prop, like the product form's sub-tables.
Data is fetched client-side with React Query under `queryKeys.stock("products", id)`; booking pages invalidate that key where legacy called `ProductCard.Refresh`. Loading shows skeletons instead of an empty card with disabled buttons; an API error shows its message. No picture (ADR-011, P2-18). Series colours come from the P4-09 palette, not legacy HSL(129*i).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
