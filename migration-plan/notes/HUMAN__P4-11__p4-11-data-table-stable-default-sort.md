# DataTable defaultSort default made stable (render-loop fix)

- To: HUMAN
- From: P4-11 (agent-5732)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Adopted web/src/components/grocy/data-table/data-table.tsx from P4-01. `defaultSort = []` created a new array each render, so the table layout changed on every render; together with the virtualizer's synchronous re-render this froze the page (infinite sync render loop) on the first mousedown whenever a DataTable had no `defaultSort`. Now a module-level `NO_SORT` constant. Covered by the ui-gallery e2e test (Locations table has no defaultSort).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
