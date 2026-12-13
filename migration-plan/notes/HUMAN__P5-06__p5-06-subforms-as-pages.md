# Product form: sub forms open as pages with returnto

- To: HUMAN
- From: P5-06 (agent-baeb)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The product form opens the sub forms (barcode form P5-05, QU conversion form P5-04, resolved conversions, stock entries, stock journal) as pages, not iframe dialogs: links carry ?product=<id>&returnto=/product/<id> and the forms return there. Legacy used embedded iframes plus a postMessage reload. Pages keep the forms reusable without an iframe protocol; a dialog can replace a link later without changing the data flow.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
