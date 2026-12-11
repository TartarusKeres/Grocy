// Owner WP: P2-14
// Legacy trigger `cascade_battery_removal` on `batteries`: AFTER DELETE, fire order 1 (final definition in migrations/0183.sql).
// Stub created by P1-02: Not implemented (WP P2-14)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER cascade_battery_removal AFTER DELETE ON batteries
// BEGIN
//   DELETE FROM battery_charge_cycles
//   WHERE battery_id = OLD.id;
//
//   DELETE FROM userfield_values
//   WHERE object_id = OLD.id
//     AND field_id IN (SELECT id FROM userfields WHERE entity = 'batteries');
// END

export const cascade_battery_removal: TriggerHook<"batteries", "DELETE"> = stubHook(
  { name: "cascade_battery_removal", table: "batteries", timing: "AFTER", event: "DELETE" },
  "P2-14",
);
