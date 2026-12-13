// Owner WP: P2-05
// Legacy view `stock_next_use` (final definition in migrations/0200.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeStockNextUse } from "@/server/services/stock/queries";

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

type Row = ViewRow<"stock_next_use">;

const columns = VIEW_SCHEMA.stock_next_use.map((c) => c.name);

/** Port of the view `stock_next_use` (stock entries in default consume order). */
export const stock_next_use: ReadModel<Row> = {
  name: "stock_next_use",
  columns,
  async query(ctx, options) {
    const repo = createRepository(ctx, { raw: true });
    const rows = await computeStockNextUse(repo);
    return applyReadModelOptions<Row>("stock_next_use", rows as unknown as Row[], options);
  },
};
