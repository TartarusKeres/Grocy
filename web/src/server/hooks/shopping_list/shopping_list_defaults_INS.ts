// Owner WP: P2-09
// Legacy trigger `shopping_list_defaults_INS` on `shopping_list`: AFTER INSERT, fire order 1 (final definition in migrations/0250.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { applyShoppingListDefaults } from "@/server/services/shopping-list/defaults";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER shopping_list_defaults_INS AFTER INSERT ON shopping_list
// BEGIN
//   UPDATE shopping_list
//   SET qu_id = (SELECT qu_id_purchase FROM products WHERE id = product_id)
//   WHERE IFNULL(qu_id, '') = ''
//     AND id = NEW.id;
//
//   UPDATE shopping_list
//   SET amount = 0
//   WHERE TYPEOF(amount) NOT IN ('integer', 'real')
//     AND id = NEW.id;
// END

export const shopping_list_defaults_INS: TriggerHook<"shopping_list", "INSERT"> = {
  name: "shopping_list_defaults_INS",
  table: "shopping_list",
  timing: "AFTER",
  event: "INSERT",
  async run(ctx, NEW) {
    await applyShoppingListDefaults(ctx.repository, NEW.id);
  },
};
