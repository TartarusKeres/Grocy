// Owner WP: P2-05
// Legacy view `uihelper_stock_entries` (final definition in migrations/0219.sql).
// Stub created by P1-02: Not implemented (WP P2-05)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW uihelper_stock_entries
// AS
// SELECT
//   *
// FROM stock s
// JOIN products_view p
//   ON s.product_id = p.id

export const uihelper_stock_entries: ReadModel<ViewRow<"uihelper_stock_entries">> = stubReadModel(
  "uihelper_stock_entries",
  "P2-05",
);
