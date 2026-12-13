// Owner WP: P2-06
// Legacy view `stock_average_product_shelf_life` (final definition in migrations/0194.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeStockAverageProductShelfLife } from "@/server/services/stock/history";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW stock_average_product_shelf_life
// AS
// SELECT
//   p.id,
//   CASE WHEN x.product_id IS NULL THEN -1 ELSE AVG(x.shelf_life_days) END AS average_shelf_life_days
// FROM products p
// LEFT JOIN (
//     SELECT
//       sl_p.product_id,
//       JULIANDAY(sl_p.best_before_date) - JULIANDAY(sl_p.purchased_date) AS shelf_life_days
//     FROM stock_log sl_p
//     WHERE sl_p.undone = 0
//       AND (
//         (sl_p.transaction_type IN ('purchase', 'inventory-correction', 'self-production') AND sl_p.stock_id NOT IN (SELECT stock_id FROM stock_edited_entries))
//         OR (sl_p.transaction_type = 'stock-edit-new' AND sl_p.stock_id IN (SELECT stock_id FROM stock_edited_entries))
//       )
//   ) x
//   ON p.id = x.product_id
// GROUP BY p.id

type Row = ViewRow<"stock_average_product_shelf_life">;

/** Port of the view `stock_average_product_shelf_life` (computed in TypeScript, `@/server/services/stock/history`). */
export const stock_average_product_shelf_life: ReadModel<Row> = {
  name: "stock_average_product_shelf_life",
  columns: VIEW_SCHEMA.stock_average_product_shelf_life.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeStockAverageProductShelfLife(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>(
      "stock_average_product_shelf_life",
      rows as unknown as Row[],
      options,
    );
  },
};
