# FIX-003: keep one cache REPLACE per stock_log write; share the stock_log read per transaction instead

- To: HUMAN
- From: FIX-003 (agent-193a)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
FIX-003's first task suggested rebuilding cache__products_last_purchased / cache__products_average_price once per product per transaction. That changes results: every legacy refresh is an INSERT OR REPLACE that gives the cache row a new id (trigger-parity tests compare those ids), and a refresh whose view has no row keeps the previous cache row, so skipping intermediate refreshes can leave a different row (e.g. undo of a multi-row purchase).

Chosen instead: every stock_log write still refreshes both caches (same writes, same ids), but the product's stock_log rows (plus rows sharing their stock_ids) are read once per transaction attempt and kept up to date by the stock_log INS/UPD/DEL hooks (trackStockLogWrite in services/stock/history). Product details (GetProductDetails, inside the booking) share the same rows. New: transactionLocal() in db/transaction.ts (per-attempt scratch state). Invariant: every stock_log write goes through the repository and fires those hooks.

Ids: allocateId is one findOneAndUpdate (pipeline: max(seq, largest id) + 1); the largest-id read happens only on a table's first allocation in a transaction. Ids are unchanged.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
