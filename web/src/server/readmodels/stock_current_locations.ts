// Owner WP: P2-05
// Legacy view `stock_current_locations` (final definition in migrations/0099.sql); exposed via /api/objects.
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeStockCurrentLocations } from "@/server/services/stock/queries";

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

type Row = ViewRow<"stock_current_locations">;

const columns = VIEW_SCHEMA.stock_current_locations.map((c) => c.name);

/** Port of the view `stock_current_locations` (stock amount per product and location). */
export const stock_current_locations: ReadModel<Row> = {
  name: "stock_current_locations",
  columns,
  async query(ctx, options) {
    const repo = createRepository(ctx, { raw: true });
    const rows = await computeStockCurrentLocations(repo);
    return applyReadModelOptions<Row>("stock_current_locations", rows as unknown as Row[], options);
  },
};
