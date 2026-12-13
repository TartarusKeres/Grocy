// Owner WP: P2-05
// Legacy view `products_volatile_status` (final definition in migrations/0177.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeProductsVolatileStatus } from "@/server/services/stock/queries";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW products_volatile_status
// AS
// SELECT
//   -1 AS id, -- Dummy
//   p.id AS product_id,
//   p.name AS product_name,
//   CASE WHEN JULIANDAY(sc.best_before_date) - JULIANDAY('now', 'localtime') < 0 THEN
//     CASE WHEN p.due_type = 1 THEN 'overdue' ELSE 'expired' END
//   ELSE
//     CASE WHEN JULIANDAY(sc.best_before_date) - JULIANDAY('now', 'localtime') < CAST(grocy_user_setting('stock_due_soon_days') AS INT) THEN
//       'due_soon'
//     ELSE
//       'ok'
//     END
//   END AS current_due_status,
//   CASE WHEN smp.id IS NOT NULL THEN 1 ELSE 0 END AS is_currently_below_min_stock_amount
// FROM products p
// LEFT JOIN stock_current sc
//   ON p.id = sc.product_id
// LEFT JOIN stock_missing_products smp
//   ON p.id = smp.id

type Row = ViewRow<"products_volatile_status">;

const columns = VIEW_SCHEMA.products_volatile_status.map((c) => c.name);

/** Port of the view `products_volatile_status` (due status and below-min flag per product). */
export const products_volatile_status: ReadModel<Row> = {
  name: "products_volatile_status",
  columns,
  async query(ctx, options) {
    const repo = createRepository(ctx, { raw: true });
    const rows = await computeProductsVolatileStatus(repo, {
      now: ctx.clock.nowLocalString(),
      dueSoonDays: await ctx.userSettings.get("stock_due_soon_days"),
    });
    return applyReadModelOptions<Row>(
      "products_volatile_status",
      rows as unknown as Row[],
      options,
    );
  },
};
