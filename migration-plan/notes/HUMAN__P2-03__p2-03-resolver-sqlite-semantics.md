# QU conversion resolver reproduces SQLite's evaluation order

- To: HUMAN
- From: P2-03 (agent-3fc6)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
quantity_unit_conversions_resolved is a TypeScript graph search (services/quantity-units/resolve.ts) that replays the legacy recursive CTEs step by step, including the SQLite details that decide which of several equally long paths wins (visible in factor and path): recursive UNION CTEs are FIFO queues; step tables are read in automatic-covering-index order (to_qu_id, then factor); plain compound UNIONs output sorted rows; GROUP BY + FIRST_VALUE(... ORDER BY depth) keeps the first row of each group in input order (the window's ORDER BY has no effect after GROUP BY). Proven against SQLite on empty/demo/edge and on 400 random graphs (resolve.test.ts). Consequence: conversions stored with product_id = '' DO form a product of their own in quantity_unit_conversions_resolved and product_qu_relations (IS NOT NULL lets '' through), as the edge snapshot shows; the P0-02 note's remark that such rows are "neither default nor product-specific" only holds for quantity_units_resolved.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
