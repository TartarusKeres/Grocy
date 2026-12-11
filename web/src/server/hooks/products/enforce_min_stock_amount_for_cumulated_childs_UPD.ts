// Owner WP: P2-04
// Legacy trigger `enforce_min_stock_amount_for_cumulated_childs_UPD` on `products`: AFTER UPDATE, fire order 5 (final definition in migrations/0207.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER enforce_min_stock_amount_for_cumulated_childs_UPD AFTER UPDATE ON products
// BEGIN
//   /*
//     When a parent product has cumulate_min_stock_amount_of_sub_products enabled,
//     the child should not have any min_stock_amount
//   */
//
//   UPDATE products
//   SET min_stock_amount = 0
//   WHERE id IN (
//       SELECT
//         p_child.id
//       FROM products p_parent
//       JOIN products p_child
//         ON p_child.parent_product_id = p_parent.id
//       WHERE p_parent.id = NEW.id
//         AND IFNULL(p_parent.cumulate_min_stock_amount_of_sub_products, 0) = 1
//       )
//     AND min_stock_amount > 0;
// END

export const enforce_min_stock_amount_for_cumulated_childs_UPD: TriggerHook<"products", "UPDATE"> =
  stubHook(
    {
      name: "enforce_min_stock_amount_for_cumulated_childs_UPD",
      table: "products",
      timing: "AFTER",
      event: "UPDATE",
    },
    "P2-04",
  );
