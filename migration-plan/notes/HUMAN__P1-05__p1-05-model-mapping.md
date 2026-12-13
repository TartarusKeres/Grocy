# Mongoose models A: types, partial unique indexes, expression index

- To: HUMAN
- From: P1-05 (agent-b72d)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
P1-05. Column types: TEXT/DATE/DATETIME -> String, INTEGER/INT/TINYINT/REAL/DECIMAL -> Number (DATE/DATETIME have NUMERIC affinity in SQLite but hold text). NOT NULL -> required (with '' accepted, P1-04). CHECK(col IN (...)) -> `checkIn()` enum validator with the SQLite text. UNIQUE -> `addUniqueIndexes()`: unique index `ux_<table>_<cols>` with partialFilterExpression `$type: ["string","number"]` per column, so NULL never conflicts and '' does, like SQLite; collation stays BINARY (case-sensitive) as in the final schema. Legacy `CREATE INDEX` statements are mirrored by name; `ix_products_performance2` uses an expression (CASE WHEN parent_product_id IS NULL THEN id ELSE parent_product_id END, active), which MongoDB cannot index, so it becomes (parent_product_id, active). The P1-04 startup test that assumed `products` is a stub now uses the dropped `batteries` stub.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
