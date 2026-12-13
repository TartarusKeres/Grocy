// Owner WP: P2-09
// Legacy view `shopping_lists_view` (final definition in migrations/0235.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";

import { computeShoppingListsView } from "@/server/services/shopping-list";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW shopping_lists_view
// AS
// SELECT
//   *,
//   (SELECT IFNULL(COUNT(*), 0) FROM shopping_list WHERE shopping_list_id = sl.id) AS item_count
// FROM shopping_lists sl

type Row = ViewRow<"shopping_lists_view">;

/** Port of the view `shopping_lists_view`. */
export const shopping_lists_view: ReadModel<Row> = {
  name: "shopping_lists_view",
  columns: VIEW_SCHEMA.shopping_lists_view.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeShoppingListsView(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>("shopping_lists_view", rows as Row[], options);
  },
};
