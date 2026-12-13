// Owner WP: P2-03
// Legacy trigger `products_UPD` on `products`: AFTER UPDATE, fire order 3 (final definition in migrations/0225.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { refreshProductConversionCache } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER products_UPD AFTER UPDATE ON products
// BEGIN
//   -- Update quantity_unit_conversions_resolved cache
//   DELETE FROM cache__quantity_unit_conversions_resolved
//   WHERE product_id = NEW.id;
//
//   INSERT INTO cache__quantity_unit_conversions_resolved
//     (product_id, from_qu_id, from_qu_name, from_qu_name_plural, to_qu_id, to_qu_name, to_qu_name_plural, factor, path)
//   SELECT product_id, from_qu_id, from_qu_name, from_qu_name_plural, to_qu_id, to_qu_name, to_qu_name_plural, factor, path
//   FROM quantity_unit_conversions_resolved
//   WHERE product_id = NEW.id;
// END

export const products_UPD: TriggerHook<"products", "UPDATE"> = {
  name: "products_UPD",
  table: "products",
  timing: "AFTER",
  event: "UPDATE",
  async run(ctx, NEW) {
    await refreshProductConversionCache(ctx.repository, NEW.id);
  },
};
