// Owner WP: P2-06
// Legacy view `uihelper_stock_journal_summary` (final definition in migrations/0114.sql).
// Stub created by P1-02: Not implemented (WP P2-06)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const uihelper_stock_journal_summary: ReadModel<ViewRow<"uihelper_stock_journal_summary">> =
  stubReadModel("uihelper_stock_journal_summary", "P2-06");
