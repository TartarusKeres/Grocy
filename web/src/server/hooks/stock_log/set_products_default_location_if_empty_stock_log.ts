// Owner WP: P2-06
// Legacy trigger `set_products_default_location_if_empty_stock_log` on `stock_log`: AFTER INSERT, fire order 2 (final definition in migrations/0157.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER set_products_default_location_if_empty_stock_log AFTER INSERT ON stock_log
// BEGIN
//   UPDATE stock_log
//   SET location_id = (SELECT location_id FROM products where id = product_id)
//   WHERE id = NEW.id
//     AND location_id IS NULL;
// END

export const set_products_default_location_if_empty_stock_log: TriggerHook<"stock_log", "INSERT"> =
  {
    name: "set_products_default_location_if_empty_stock_log",
    table: "stock_log",
    timing: "AFTER",
    event: "INSERT",
    async run(ctx, NEW) {
      // `location_id IS NULL` only (`''` is kept); the subquery gives NULL for an unknown product.
      const filter = { id: NEW.id, location_id: null } as never;
      if (!(await ctx.repository.findOne("stock_log", filter))) return;
      const product = await ctx.repository.findOne("products", { id: NEW.product_id } as never);
      await ctx.repository.update("stock_log", filter, {
        location_id: (product?.location_id ?? null) as never,
      });
    },
  };
