// Owner WP: P2-05
// Legacy view `stock_current_location_content` (final definition in migrations/0103.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeStockCurrentLocationContent } from "@/server/services/stock/queries";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW stock_current_location_content
// AS
// SELECT
//   IFNULL(s.location_id, p.location_id) AS location_id,
//   s.product_id,
//   SUM(s.amount) AS amount,
//   ROUND(SUM(IFNULL(s.price, 0) * s.amount), 2) AS value,
//   MIN(s.best_before_date) AS best_before_date,
//   IFNULL((SELECT SUM(amount) FROM stock WHERE product_id = s.product_id AND location_id = s.location_id AND open = 1), 0) AS amount_opened
// FROM stock s
// JOIN products p
//   ON s.product_id = p.id
//   AND p.active = 1
// GROUP BY IFNULL(s.location_id, p.location_id), s.product_id

type Row = ViewRow<"stock_current_location_content">;

const columns = VIEW_SCHEMA.stock_current_location_content.map((c) => c.name);

/** Port of the view `stock_current_location_content` (stock per location and product). */
export const stock_current_location_content: ReadModel<Row> = {
  name: "stock_current_location_content",
  columns,
  async query(ctx, options) {
    const repo = createRepository(ctx, { raw: true });
    const rows = await computeStockCurrentLocationContent(repo);
    return applyReadModelOptions<Row>(
      "stock_current_location_content",
      rows as unknown as Row[],
      options,
    );
  },
};
