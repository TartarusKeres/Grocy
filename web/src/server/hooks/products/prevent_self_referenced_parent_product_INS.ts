// Owner WP: P2-04
// Legacy trigger `prevent_self_referenced_parent_product_INS` on `products`: AFTER INSERT, fire order 1, RAISE(ABORT) (final definition in migrations/0257.sql).
import "server-only";

import { ConstraintError, type TriggerHook } from "@/server/contracts";
import { sqlEquals } from "@/server/services/quantity-units";
import { stored } from "@/server/services/products";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_self_referenced_parent_product_INS AFTER INSERT ON products
// BEGIN
// SELECT CASE WHEN((
//   SELECT 1
//   FROM products p
//   WHERE p.id = NEW.id
//     AND p.id = p.parent_product_id
//   )
//   NOTNULL) THEN RAISE(ABORT, 'A product cannot reference itself as a parent product') END;
// END

export const prevent_self_referenced_parent_product_INS: TriggerHook<"products", "INSERT"> = {
  name: "prevent_self_referenced_parent_product_INS",
  table: "products",
  timing: "AFTER",
  event: "INSERT",
  async run(ctx, NEW) {
    const product = await ctx.repository.findById("products", NEW.id);
    if (product && sqlEquals(stored(product.id), stored(product.parent_product_id))) {
      throw new ConstraintError("A product cannot reference itself as a parent product");
    }
  },
};
