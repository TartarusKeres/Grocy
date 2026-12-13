// Owner WP: P2-04
// Legacy trigger `enforce_parent_product_id_null_when_empty_UPD` on `products`: AFTER UPDATE, fire order 6 (final definition in migrations/0207.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER enforce_parent_product_id_null_when_empty_UPD AFTER UPDATE ON products
// BEGIN
//   UPDATE products
//   SET parent_product_id = NULL
//   WHERE id = NEW.id
//     AND IFNULL(parent_product_id, '') = '';
// END

export const enforce_parent_product_id_null_when_empty_UPD: TriggerHook<"products", "UPDATE"> = {
  name: "enforce_parent_product_id_null_when_empty_UPD",
  table: "products",
  timing: "AFTER",
  event: "UPDATE",
  async run(ctx, NEW) {
    // `IFNULL(parent_product_id, '') = ''` also matches NULL: the (no-op) update still fires the
    // product's UPDATE hooks, as in legacy.
    await ctx.repository.update(
      "products",
      { id: NEW.id, parent_product_id: { $in: [null, ""] as never[] } },
      { parent_product_id: null },
    );
  },
};
