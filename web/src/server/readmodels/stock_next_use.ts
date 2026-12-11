// Owner WP: P2-05
// Legacy view `stock_next_use` (final definition in migrations/0200.sql).
// Stub created by P1-02: Not implemented (WP P2-05)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW stock_next_use
// AS
//
// /*
//   The default consume rule is:
//   Opened first, then first due first, then first in first out
//   Apart from that products at their default consume location should be consumed first
//
//   This orders the stock entries by that
//   => Highest "priority" per product = the stock entry to use next
//   => ORDER BY clause = ORDER BY priority DESC, open DESC, best_before_date ASC, purchased_date ASC
// */
//
// SELECT
//   (ROW_NUMBER() OVER(PARTITION BY s.product_id ORDER BY CASE WHEN IFNULL(p.default_consume_location_id, -1) = s.location_id THEN 0 ELSE 1 END ASC, s.open DESC, s.best_before_date ASC, s.purchased_date ASC)) * -1 AS priority,
//   s.*
// FROM stock s
// JOIN products p
//   ON p.id = s.product_id
// ORDER BY CASE WHEN IFNULL(p.default_consume_location_id, -1) = s.location_id THEN 0 ELSE 1 END ASC, s.open DESC, s.best_before_date ASC, s.purchased_date ASC

export const stock_next_use: ReadModel<ViewRow<"stock_next_use">> = stubReadModel(
  "stock_next_use",
  "P2-05",
);
