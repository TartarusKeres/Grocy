# P5-04: master data page flows and legacy quirks

- To: HUMAN
- From: P5-04 (agent-8708)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
UI flow choices for the master data pages (no business-logic change; writes go through /api/objects):

- Lists (locations, stores, product groups) open Add/Edit in an EditPage dialog instead of the legacy iframe `?embedded` dialog; after a save the dialog closes and the list re-renders (router.refresh). The standalone pages `/location/{id|new}`, `/shoppinglocation/…`, `/productgroup/…` return to their list after saving. `?embedded` is not read (no iframes).
- Product group page opened as a plain page: legacy posted CloseLastModal and did nothing visible; the new page returns to /productgroups.
- Quantity unit form: Enter saves with "Save & continue" (legacy keydown handler targeted a missing id, so Enter did nothing). Plural forms textarea and "Test plural forms" are not shown (English has 2 plural forms, ADR-011); /quantityunitpluraltesting is kept, reachable by URL only.
- QU conversion page: after saving it goes to /quantityunit/{qu-unit}, else /product/{product}, else /quantityunits (legacy without qu-unit only messaged its parent dialog). QuConversionEditDialog is exported for P5-06.
- Delete failures show an error toast with the API message (legacy logged to the console only).
- /quantityunitconversionsresolved reads cache__quantity_unit_conversions_resolved directly like legacy (product_id IS NULL rows unless ?product=); an unknown ?product= answers 404 (legacy crashed).
- Default conversions on the unit form use raw values: product_id '' is not NULL (P0-02 quirk), so such rows are not listed, like legacy SQL.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
