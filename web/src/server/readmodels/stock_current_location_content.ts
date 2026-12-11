// Owner WP: P2-05
// Legacy view `stock_current_location_content` (final definition in migrations/0103.sql).
// Stub created by P1-02: Not implemented (WP P2-05)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const stock_current_location_content: ReadModel<ViewRow<"stock_current_location_content">> =
  stubReadModel("stock_current_location_content", "P2-05");
