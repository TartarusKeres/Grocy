// Owner WP: P2-09
// Legacy view `shopping_lists_view` (final definition in migrations/0235.sql).
// Stub created by P1-02: Not implemented (WP P2-09)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW shopping_lists_view
// AS
// SELECT
//   *,
//   (SELECT IFNULL(COUNT(*), 0) FROM shopping_list WHERE shopping_list_id = sl.id) AS item_count
// FROM shopping_lists sl

export const shopping_lists_view: ReadModel<ViewRow<"shopping_lists_view">> = stubReadModel(
  "shopping_lists_view",
  "P2-09",
);
