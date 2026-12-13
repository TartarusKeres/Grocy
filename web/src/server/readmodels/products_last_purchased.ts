// Owner WP: P2-06
// Legacy view `products_last_purchased` (final definition in migrations/0236.sql); exposed via /api/objects.
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeProductsLastPurchased } from "@/server/services/stock/history";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW products_last_purchased
// AS
// SELECT
//   1 AS id, -- Dummy, LessQL needs an id column
//   sl.product_id,
//   sl.amount,
//   sl.best_before_date,
//   sl.purchased_date,
//   sl.location_id,
//   sl.shopping_location_id,
//   IFNULL((SELECT price FROM products_price_history WHERE product_id = sl.product_id ORDER BY purchased_date DESC LIMIT 1), 0) AS price
// FROM stock_log sl
// JOIN (
//   /*
//     This subquery gets the ID of the stock_log row (per product) which referes to the last purchase transaction,
//     while taking undone and edited transactions into account
//   */
//   SELECT
//     sl1.product_id,
//     MAX(sl1.id) stock_log_id_of_last_purchase
//   FROM stock_log sl1
//   JOIN (
//     /*
//       This subquery finds the last purchased date per product,
//       there can be multiple purchase transactions per day, therefore a JOIN by purchased_date
//       for the outer query on this and then take MAX id of stock_log (of that day)
//     */
//     SELECT
//       sl2.product_id,
//       MAX(sl2.purchased_date) AS last_purchased_date
//     FROM stock_log sl2
//     WHERE sl2.undone = 0
//       AND (
//         (sl2.transaction_type IN ('purchase', 'inventory-correction', 'self-production') AND sl2.stock_id NOT IN (SELECT stock_id FROM stock_edited_entries))
//         OR (sl2.transaction_type = 'stock-edit-new' AND sl2.stock_id IN (SELECT stock_id FROM stock_edited_entries) AND sl2.id IN (SELECT stock_log_id_of_newest_edited_entry FROM stock_edited_entries))
//       )
//     GROUP BY sl2.product_id
//   ) x2
//     ON sl1.product_id = x2.product_id
//     AND sl1.purchased_date = x2.last_purchased_date
//   WHERE sl1.undone = 0
//     AND (
//       (sl1.transaction_type IN ('purchase', 'inventory-correction', 'self-production') AND sl1.stock_id NOT IN (SELECT stock_id FROM stock_edited_entries))
//       OR (sl1.transaction_type = 'stock-edit-new' AND sl1.stock_id IN (SELECT stock_id FROM stock_edited_entries) AND sl1.id IN (SELECT stock_log_id_of_newest_edited_entry FROM stock_edited_entries))
//     )
//   GROUP BY sl1.product_id
// ) x
//   ON sl.product_id = x.product_id
//   AND sl.id = x.stock_log_id_of_last_purchase

type Row = ViewRow<"products_last_purchased">;

/** Port of the view `products_last_purchased` (computed in TypeScript, `@/server/services/stock/history`). */
export const products_last_purchased: ReadModel<Row> = {
  name: "products_last_purchased",
  columns: VIEW_SCHEMA.products_last_purchased.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeProductsLastPurchased(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>("products_last_purchased", rows as unknown as Row[], options);
  },
};
