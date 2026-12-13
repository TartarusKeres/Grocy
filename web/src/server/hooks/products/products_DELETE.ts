// Owner WP: P2-03
// Legacy trigger `products_DELETE` on `products`: AFTER DELETE, fire order 1 (final definition in migrations/0225.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER products_DELETE AFTER DELETE ON products
// BEGIN
//   -- Update quantity_unit_conversions_resolved cache
//   DELETE FROM cache__quantity_unit_conversions_resolved
//   WHERE product_id = OLD.id;
// END

export const products_DELETE: TriggerHook<"products", "DELETE"> = {
  name: "products_DELETE",
  table: "products",
  timing: "AFTER",
  event: "DELETE",
  async run(ctx, _NEW, OLD) {
    await ctx.repository.delete("cache__quantity_unit_conversions_resolved", {
      product_id: OLD.id,
    });
  },
};
