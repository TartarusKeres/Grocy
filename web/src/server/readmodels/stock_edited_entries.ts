// Owner WP: P2-06
// Legacy view `stock_edited_entries` (final definition in migrations/0230.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeStockEditedEntries } from "@/server/services/stock/history";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW stock_edited_entries
// AS
// /*
//   Returns stock_id's which have been edited manually
// */
// SELECT
//   x.stock_id,
//   x.stock_log_id_of_newest_edited_entry,
//
//   -- When an origin entry was edited, the new origin amount is the one of the newest "stock-edit-new" + all
//   -- previous consume transactions (mind that consume transaction amounts are negative, hence here - instead of +)
//   (
//     SELECT amount
//     FROM stock_log sli
//     WHERE sli.id = x.stock_log_id_of_newest_edited_entry
//   )
//   -
//   IFNULL((
//     SELECT SUM(amount)
//     FROM stock_log sli_consumed
//     WHERE sli_consumed.stock_id = x.stock_id
//       AND sli_consumed.transaction_type IN ('consume', 'inventory-correction')
//       AND sli_consumed.id < x.stock_log_id_of_newest_edited_entry
//       AND sli_consumed.amount < 0
//       AND sli_consumed.undone = 0), 0) AS edited_origin_amount
// FROM (
//   SELECT
//     sl_add.stock_id,
//     MAX(sl_edit.id) AS stock_log_id_of_newest_edited_entry
//   FROM stock_log sl_add
//   JOIN stock_log sl_edit
//     ON sl_add.stock_id = sl_edit.stock_id
//     AND sl_edit.transaction_type = 'stock-edit-new'
//   WHERE sl_add.transaction_type IN ('purchase', 'inventory-correction', 'self-production')
//     AND sl_add.amount > 0
// GROUP BY sl_add.stock_id
// ) x
// JOIN stock_log sl_edit
//   ON x.stock_log_id_of_newest_edited_entry = sl_edit.id

type Row = ViewRow<"stock_edited_entries">;

/** Port of the view `stock_edited_entries` (computed in TypeScript, `@/server/services/stock/history`). */
export const stock_edited_entries: ReadModel<Row> = {
  name: "stock_edited_entries",
  columns: VIEW_SCHEMA.stock_edited_entries.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeStockEditedEntries(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>("stock_edited_entries", rows as unknown as Row[], options);
  },
};
