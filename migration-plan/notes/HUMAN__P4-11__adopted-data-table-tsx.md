# P4-11 adopted 1 file(s)

- To: HUMAN
- From: P4-11 (agent-5732)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Adopted: web/src/components/grocy/data-table/data-table.tsx (from P4-01).
Reason: Fix render loop: defaultSort defaulted to a new [] each render, so tables without defaultSort re-rendered synchronously forever once the virtualizer fired (froze the page on first mousedown). Stable NO_SORT constant.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
