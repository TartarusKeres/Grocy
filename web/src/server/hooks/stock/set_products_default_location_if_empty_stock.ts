// Owner WP: P2-05
// Legacy trigger `set_products_default_location_if_empty_stock` on `stock`: AFTER INSERT, fire order 2 (final definition in migrations/0095.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER set_products_default_location_if_empty_stock AFTER INSERT ON stock
// BEGIN
//   UPDATE stock
//   SET location_id = (SELECT location_id FROM products where id = product_id)
//   WHERE id = NEW.id
//     AND location_id IS NULL;
// END

export const set_products_default_location_if_empty_stock: TriggerHook<"stock", "INSERT"> = {
  name: "set_products_default_location_if_empty_stock",
  table: "stock",
  timing: "AFTER",
  event: "INSERT",
  async run(ctx, NEW) {
    // `location_id IS NULL` only (`''` is kept); the subquery gives NULL for an unknown product.
    const filter = { id: NEW.id, location_id: null } as never;
    if (!(await ctx.repository.findOne("stock", filter))) return;
    const product =
      NEW.product_id === null
        ? null
        : await ctx.repository.findOne("products", { id: NEW.product_id } as never);
    await ctx.repository.update("stock", filter, {
      location_id: (product?.location_id ?? null) as never,
    });
  },
};
