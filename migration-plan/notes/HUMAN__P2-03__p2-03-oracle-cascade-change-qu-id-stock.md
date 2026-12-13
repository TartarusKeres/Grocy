# Product trigger tests drop cascade_change_qu_id_stock in the oracle

- To: HUMAN
- From: P2-03 (agent-3fc6)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The oracle's SQLite 3.54 cannot compile any INSERT/UPDATE on products while the legacy trigger cascade_change_qu_id_stock exists: "VIEWs and/or subqueries nested too deep" (its 14 subqueries on the recursive view, nested through the product triggers; legacy's 3.46 accepted it). P2-03's product hook tests run the legacy statement through a function that first drops that trigger; they never change qu_id_stock, so its WHEN is false and nothing changes. They also compare cache rows without ids, because unported P2-04 AFTER UPDATE triggers re-update the product in legacy and so re-run the cache refresh (ids shift by one batch).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
