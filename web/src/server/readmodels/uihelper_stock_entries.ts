// Owner WP: P2-05
// Legacy view `uihelper_stock_entries` (final definition in migrations/0219.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeProductsView } from "@/server/services/products";
import { computeUihelperStockEntries } from "@/server/services/stock/queries";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW uihelper_stock_entries
// AS
// SELECT
//   *
// FROM stock s
// JOIN products_view p
//   ON s.product_id = p.id

type Row = ViewRow<"uihelper_stock_entries">;

const columns = VIEW_SCHEMA.uihelper_stock_entries.map((c) => c.name);

/** Port of the view `uihelper_stock_entries` (stock entries joined with `products_view`). */
export const uihelper_stock_entries: ReadModel<Row> = {
  name: "uihelper_stock_entries",
  columns,
  async query(ctx, options) {
    const repo = createRepository(ctx, { raw: true });
    const rows = await computeUihelperStockEntries(repo, await computeProductsView(repo), columns);
    return applyReadModelOptions<Row>("uihelper_stock_entries", rows as unknown as Row[], options);
  },
};
