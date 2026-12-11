// Owner WP: P2-02
// Legacy trigger `prevent_empty_userfields_UPD` on `userfield_values`: AFTER UPDATE, fire order 1 (final definition in migrations/0178.sql).
// Stub created by P1-02: Not implemented (WP P2-02)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_empty_userfields_UPD AFTER UPDATE ON userfield_values
// BEGIN
//   DELETE FROM userfield_values
//   WHERE id = NEW.id
//     AND IFNULL(value, '') = '';
// END

export const prevent_empty_userfields_UPD: TriggerHook<"userfield_values", "UPDATE"> = stubHook(
  {
    name: "prevent_empty_userfields_UPD",
    table: "userfield_values",
    timing: "AFTER",
    event: "UPDATE",
  },
  "P2-02",
);
