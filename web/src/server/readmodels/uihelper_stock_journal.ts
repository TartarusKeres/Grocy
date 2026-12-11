// Owner WP: P2-06
// Legacy view `uihelper_stock_journal` (final definition in migrations/0178.sql).
// Stub created by P1-02: Not implemented (WP P2-06)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const uihelper_stock_journal: ReadModel<ViewRow<"uihelper_stock_journal">> = stubReadModel(
  "uihelper_stock_journal",
  "P2-06",
);
