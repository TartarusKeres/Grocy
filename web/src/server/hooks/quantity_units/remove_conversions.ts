// Owner WP: P2-03
// Legacy trigger `remove_conversions` on `quantity_units`: AFTER DELETE, fire order 1 (final definition in migrations/0171.sql).
// Stub created by P1-02: Not implemented (WP P2-03)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER remove_conversions AFTER DELETE ON quantity_units
// BEGIN
//   DELETE FROM quantity_unit_conversions
//   WHERE from_qu_id = OLD.id
//     OR to_qu_id = OLD.id;
// END

export const remove_conversions: TriggerHook<"quantity_units", "DELETE"> = stubHook(
  { name: "remove_conversions", table: "quantity_units", timing: "AFTER", event: "DELETE" },
  "P2-03",
);
