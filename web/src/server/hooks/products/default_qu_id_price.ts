// Owner WP: P2-04
// Legacy trigger `default_qu_id_price` on `products`: AFTER INSERT, fire order 4 (final definition in migrations/0219.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER default_qu_id_price AFTER INSERT ON products
// BEGIN
//   UPDATE products
//   SET qu_id_price = qu_id_purchase
//   WHERE id = NEW.id
//     AND IFNULL(qu_id_price, 0) = 0;
// END

export const default_qu_id_price: TriggerHook<"products", "INSERT"> = {
  name: "default_qu_id_price",
  table: "products",
  timing: "AFTER",
  event: "INSERT",
  async run(ctx, NEW) {
    // IFNULL(qu_id_price, 0) = 0 (`''` is not 0)
    await ctx.repository.update(
      "products",
      { id: NEW.id, qu_id_price: { $in: [null, 0] as never[] } },
      (row) => ({ qu_id_price: row.qu_id_purchase }),
    );
  },
};
