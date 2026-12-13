# Stock journal, summary and spendings page deviations

- To: HUMAN
- From: P5-11 (agent-21c6)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Journal/summary client filters (transaction type, location, user, summary product) match by value (type key, location id, user display name / id) instead of legacy DataTables text search on the column; same result for legacy data without substring false positives.
- Journal undo: confirm (P4-11 p4-11-journal-undo-confirm), then router.refresh() re-reads the journal, so every row of the correlation shows muted + "Undone on" from the server instead of the legacy in-place DOM edit. Errors toast the API error_message.
- Journal row menu: links open as full pages (no embedded iframe dialogs). Dropped: "Product overview" (no product card component exists yet) and "Print Product Grocycode on label printer" (ADR-011).
- Journal "Date range": the template SelectFilter puts "All" (months=9999) first instead of last; an unknown months value is shown as "<n> months".
- Spendings: the daterangepicker becomes a "Date range" preset select (legacy ranges; "Custom range" when none matches) plus From/To date pickers and an Apply button; all set start_date/end_date and reload like legacy. Chart = P4-09 DoughnutChart (slice labels, total in the centre).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
