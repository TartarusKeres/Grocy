// Owner WP: P2-04
// Legacy trigger `enfore_product_nesting_level` on `products`: BEFORE UPDATE, fire order 2, RAISE(ABORT) (final definition in migrations/0254.sql).
import "server-only";

import { ConstraintError, type TriggerHook } from "@/server/contracts";
import { isNullOrEmpty, stored } from "@/server/services/products";
import { sqlEquals } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER enfore_product_nesting_level BEFORE UPDATE ON products
// BEGIN
//   -- Currently only 1 level is supported
//     SELECT CASE WHEN((
//         SELECT 1
//         FROM products p
//         WHERE IFNULL(NEW.parent_product_id, '') != ''
//             AND IFNULL(parent_product_id, '') = NEW.id
//     ) NOTNULL) THEN RAISE(ABORT, 'Unsupported product nesting level detected (currently only 1 level is supported)') END;
// END

export const enfore_product_nesting_level: TriggerHook<"products", "UPDATE"> = {
  name: "enfore_product_nesting_level",
  table: "products",
  timing: "BEFORE",
  event: "UPDATE",
  async run(ctx, NEW) {
    if (isNullOrEmpty(NEW.parent_product_id)) return;
    // IFNULL(parent_product_id, '') = NEW.id
    const products = await ctx.repository.find("products");
    if (products.some((p) => sqlEquals(stored(p.parent_product_id) ?? "", stored(NEW.id)))) {
      throw new ConstraintError(
        "Unsupported product nesting level detected (currently only 1 level is supported)",
      );
    }
  },
};
