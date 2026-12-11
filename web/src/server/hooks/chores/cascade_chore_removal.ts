// Owner WP: P2-13
// Legacy trigger `cascade_chore_removal` on `chores`: AFTER DELETE, fire order 1 (final definition in migrations/0183.sql).
// Stub created by P1-02: Not implemented (WP P2-13)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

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

export const cascade_chore_removal: TriggerHook<"chores", "DELETE"> = stubHook(
  { name: "cascade_chore_removal", table: "chores", timing: "AFTER", event: "DELETE" },
  "P2-13",
);
