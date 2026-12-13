// Owner WP: P2-13
// Legacy trigger `cascade_chore_removal` on `chores`: AFTER DELETE, fire order 1 (final definition in migrations/0183.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { sqlFilterValue } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER cascade_chore_removal AFTER DELETE ON chores
// BEGIN
//   DELETE FROM chores_log
//   WHERE chore_id = OLD.id;
//
//   DELETE FROM userfield_values
//   WHERE object_id = OLD.id
//     AND field_id IN (SELECT id FROM userfields WHERE entity = 'chores');
// END

export const cascade_chore_removal: TriggerHook<"chores", "DELETE"> = {
  name: "cascade_chore_removal",
  table: "chores",
  timing: "AFTER",
  event: "DELETE",
  async run(ctx, _NEW, OLD) {
    await ctx.repository.delete("chores_log", { chore_id: sqlFilterValue(OLD.id) });
    // `DELETE FROM userfield_values …`: dropped by ADR-011 (userfields).
  },
};
