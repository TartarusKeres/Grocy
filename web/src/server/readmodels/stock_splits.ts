// Owner WP: P2-05
// Legacy view `stock_splits` (final definition in migrations/0178.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeStockSplits } from "@/server/services/stock/queries";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW stock_splits
// AS
//
// /*
//   Helper view which shows splitted stock rows which could be compacted
//
//   Stock entries with a stock_id starting with "x"
//   and those with userfields shouldn't be compacted
// */
//
// SELECT
//   s.product_id,
//   SUM(s.amount) AS total_amount,
//   MIN(s.stock_id) AS stock_id_to_keep,
//   MAX(s.id) AS id_to_keep,
//   GROUP_CONCAT(s.id) AS id_group,
//   GROUP_CONCAT(s.stock_id) AS stock_id_group,
//   s.id -- Dummy
// FROM stock s
// WHERE s.stock_id NOT LIKE 'x%'
//   AND NOT EXISTS(
//     SELECT 1 FROM userfield_values
//     WHERE object_id = s.stock_id
//       AND field_id IN (SELECT id FROM userfields WHERE entity = 'stock')
//       AND IFNULL(value, '') != ''
//     )
// GROUP BY s.product_id, s.best_before_date, s.purchased_date, s.price, s.open, s.opened_date, s.location_id, s.shopping_location_id, IFNULL(s.note, '')
// HAVING COUNT(*) > 1

type Row = ViewRow<"stock_splits">;

const columns = VIEW_SCHEMA.stock_splits.map((c) => c.name);

/** Port of the view `stock_splits` (stock entries that could be compacted). */
export const stock_splits: ReadModel<Row> = {
  name: "stock_splits",
  columns,
  async query(ctx, options) {
    const repo = createRepository(ctx, { raw: true });
    const rows = await computeStockSplits(repo);
    return applyReadModelOptions<Row>("stock_splits", rows as unknown as Row[], options);
  },
};
