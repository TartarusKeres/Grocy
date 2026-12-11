// Owner WP: P2-02
// Legacy trigger `cascade_userfield_removal` on `userfields`: AFTER DELETE, fire order 1 (final definition in migrations/0183.sql).
// Stub created by P1-02: Not implemented (WP P2-02)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER cascade_userfield_removal AFTER DELETE ON userfields
// BEGIN
//   DELETE FROM userfield_values
//   WHERE object_id = OLD.id
//     AND field_id = OLD.id;
// END

export const cascade_userfield_removal: TriggerHook<"userfields", "DELETE"> = stubHook(
  { name: "cascade_userfield_removal", table: "userfields", timing: "AFTER", event: "DELETE" },
  "P2-02",
);
