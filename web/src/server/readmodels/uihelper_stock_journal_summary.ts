// Owner WP: P2-06
// Legacy view `uihelper_stock_journal_summary` (final definition in migrations/0114.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeUihelperStockJournalSummary } from "@/server/services/stock/history";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW uihelper_stock_journal_summary
// AS
// SELECT
//   user_id AS id, -- Dummy, LessQL needs an id column
//   user_id, u.display_name AS user_display_name,
//   p.name AS product_name,
//   product_id,
//   transaction_type,
//   qu.name AS qu_name,
//   qu.name_plural AS qu_name_plural,
//   SUM(amount) AS amount
// FROM stock_log sl
// JOIN users_dto u
//   on sl.user_id = u.id
// JOIN products p
//   ON sl.product_id = p.id
// JOIN quantity_units qu
//   ON p.qu_id_stock = qu.id
// WHERE undone = 0
// GROUP BY user_id, product_id, transaction_type

type Row = ViewRow<"uihelper_stock_journal_summary">;

/** Port of the view `uihelper_stock_journal_summary` (computed in TypeScript, `@/server/services/stock/history`). */
export const uihelper_stock_journal_summary: ReadModel<Row> = {
  name: "uihelper_stock_journal_summary",
  columns: VIEW_SCHEMA.uihelper_stock_journal_summary.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeUihelperStockJournalSummary(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>(
      "uihelper_stock_journal_summary",
      rows as unknown as Row[],
      options,
    );
  },
};
