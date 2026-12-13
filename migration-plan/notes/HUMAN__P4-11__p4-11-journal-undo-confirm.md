# Journal undo asks for confirmation; paging optional

- To: HUMAN
- From: P4-11 (agent-5732)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy journals undo a booking on click without a confirmation and show every row inside the date-range filter (no paging). ui-guidelines.md asks for "Paged table" and "Undo action per row (with confirmation)". Decision: `useJournalUndo` asks "Are you sure you want to undo this booking?" by default (pass `confirm: false` for legacy behaviour); success/failure toasts follow legacy ("Booking successfully undone" / API error_message). `JournalPager` is optional: use it only where the API pages; otherwise show all rows of the date range like legacy.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
