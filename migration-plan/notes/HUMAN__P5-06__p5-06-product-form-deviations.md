# Product form: deliberate differences from legacy

- To: HUMAN
- From: P5-06 (agent-baeb)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
1. Deleting a barcode or conversion only deletes it and refreshes the page; legacy also clicked "Save" on the product form (saving unsaved edits) before reloading. The new form keeps unsaved edits instead.
2. returnto is accepted only as a same-origin path (open-redirect guard); product-name is appended with "?" when returnto has no query (legacy always used "&").
3. Grocycode section shows the code text (grcy:p:<id>); the image and Download link wait for P2-19b (release B4). Picture section left as a named slot for P2-18 (B1). Label printer fields, userfields and external lookup flow dropped (ADR-011/scope).
4. Unit selects in edit mode: legacy quantityunitsReferenced (units with a resolved conversion, or all units without stock journal). While the quantity_unit_conversions_resolved read model is a stub (P2-03), products with stock journal get the active units.
5. Tooltips (question-mark icons) become visible hint text under the controls.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
