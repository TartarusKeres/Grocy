// Owner WP: P2-06
// Legacy view `uihelper_stock_journal` (final definition in migrations/0178.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeUihelperStockJournal } from "@/server/services/stock/history";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW uihelper_stock_journal
// AS
// SELECT
//   sl.id,
//   sl.row_created_timestamp,
//   sl.correlation_id,
//   sl.undone,
//   sl.undone_timestamp,
//   sl.transaction_type,
//   sl.spoiled,
//   sl.amount,
//   sl.location_id,
//   l.name AS location_name,
//   p.name AS product_name,
//   qu.name AS qu_name,
//   qu.name_plural AS qu_name_plural,
//   u.display_name AS user_display_name,
//   p.id AS product_id,
//   sl.note,
//   sl.stock_id
// FROM stock_log sl
// LEFT JOIN users_dto u
//   ON sl.user_id = u.id
// JOIN products p
//   ON sl.product_id = p.id
// JOIN locations l
//   ON sl.location_id = l.id
// JOIN quantity_units qu
//   ON p.qu_id_stock = qu.id

type Row = ViewRow<"uihelper_stock_journal">;

/** Port of the view `uihelper_stock_journal` (computed in TypeScript, `@/server/services/stock/history`). */
export const uihelper_stock_journal: ReadModel<Row> = {
  name: "uihelper_stock_journal",
  columns: VIEW_SCHEMA.uihelper_stock_journal.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeUihelperStockJournal(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>("uihelper_stock_journal", rows as unknown as Row[], options);
  },
};
