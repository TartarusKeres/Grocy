// Owner WP: P2-06
// Legacy view `stock_average_product_shelf_life` (final definition in migrations/0194.sql).
// Stub created by P1-02: Not implemented (WP P2-06)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const stock_average_product_shelf_life: ReadModel<
  ViewRow<"stock_average_product_shelf_life">
> = stubReadModel("stock_average_product_shelf_life", "P2-06");
