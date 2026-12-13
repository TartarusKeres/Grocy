# products_view returns 1 for a missing cached factor

- To: HUMAN
- From: P2-04 (agent-5717)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
products_view's IFNULL(quc.factor, 1.0) returns the cached factor text as stored ("1000.0") when a cache row matches, else the number 1 (SQLite REAL 1.0). No fixture row hits the fallback; the cache normally has a row for every product unit.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
