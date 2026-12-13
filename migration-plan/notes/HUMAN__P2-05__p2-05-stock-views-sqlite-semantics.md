# Stock views computed in TS with SQLite bare-column and date semantics

- To: HUMAN
- From: P2-05 (agent-587f)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The 10 current-stock views are computed in TypeScript from raw stored values (services/stock/queries/views.ts), like P2-03/P2-04.
- Bare columns follow SQLite: with two MIN/MAX aggregates (stock_current part 1 qucr.factor, stock_splits.id) the group's last row wins (legacy plan order: parent, sub id, stock id); with one MIN (stock_current_location_content s.location_id) the row holding the minimum wins.
- UNION is a distinct-by-value merge; ROW_NUMBER ties in stock_next_use break by stock id.
- stock_splits drops the userfield_values condition (userfields dropped by ADR-011).
- products_volatile_status uses ctx.clock.nowLocalString() for JULIANDAY('now','localtime') and ctx.userSettings stock_due_soon_days.
- GetDueProducts/GetExpiredProducts use date('now') = the UTC date of ctx.clock.now(), as SQLite does.
- uihelper_* views join products_view rows from computeProductsView (output values, '' already null).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
