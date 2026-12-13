// Owner WP: P2-09
// Legacy trigger `remove_items_from_deleted_shopping_list` on `shopping_lists`: AFTER DELETE, fire order 1 (final definition in migrations/0107.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER remove_items_from_deleted_shopping_list AFTER DELETE ON shopping_lists
// BEGIN
//     DELETE FROM shopping_list WHERE shopping_list_id = OLD.id;
// END

export const remove_items_from_deleted_shopping_list: TriggerHook<"shopping_lists", "DELETE"> = {
  name: "remove_items_from_deleted_shopping_list",
  table: "shopping_lists",
  timing: "AFTER",
  event: "DELETE",
  async run(ctx, _NEW, OLD) {
    await ctx.repository.delete("shopping_list", { shopping_list_id: OLD.id });
  },
};
