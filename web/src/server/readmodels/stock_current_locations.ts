// Owner WP: P2-05
// Legacy view `stock_current_locations` (final definition in migrations/0099.sql); exposed via /api/objects.
// Stub created by P1-02: Not implemented (WP P2-05)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW stock_current_locations
// AS
// SELECT
//   1 AS id, -- Dummy, LessQL needs an id column
//   s.product_id,
//         SUM(s.amount) as amount,
//   s.location_id AS location_id,
//   l.name AS location_name,
//   l.is_freezer AS location_is_freezer
// FROM stock s
// JOIN locations l
//   ON s.location_id = l.id
// GROUP BY s.product_id, s.location_id, l.name

export const stock_current_locations: ReadModel<ViewRow<"stock_current_locations">> = stubReadModel(
  "stock_current_locations",
  "P2-05",
);
