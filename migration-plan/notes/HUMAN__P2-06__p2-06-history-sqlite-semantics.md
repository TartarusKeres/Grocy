# Stock history views: SQLite integer division and ORDER BY tie order

- To: HUMAN
- From: P2-06 (agent-5055)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- products_average_price keeps SQLite's INTEGER / INTEGER truncation: when every amount and price of a product is integral (NUMERIC affinity stores them as INTEGER), the average is truncated (1 and 2 -> 1, not 1.5). Typed arithmetic in services/stock/history/views.ts; trigger-parity test covers it.
- products_last_purchased.price takes the newest products_price_history row; ties on purchased_date keep the legacy scan order of index ix_stock_log_performance2 (product_id, best_before_date, purchased_date, transaction_type, stock_id, undone, rowid).
- stock_log_DEL keeps the legacy bug: it deletes cache rows WHERE product_id = OLD.id (the stock_log id), not OLD.product_id.
- The cache hooks compute the views over one product's stock_log rows plus all rows sharing their stock_ids (exact for that product), not the whole table.
- Journal "months" filter: subtractMonths reproduces SQLite DATE(d, '-N months') day overflow; ties of row_created_timestamp DESC keep stock_log id order.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
