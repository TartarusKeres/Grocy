// Owner WP: P2-02
// Legacy trigger `prevent_empty_userfields_INS` on `userfield_values`: AFTER INSERT, fire order 2 (final definition in migrations/0178.sql).
// Stub created by P1-02: Not implemented (WP P2-02)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_empty_userfields_INS AFTER INSERT ON userfield_values
// BEGIN
//   DELETE FROM userfield_values
//   WHERE id = NEW.id
//     AND IFNULL(value, '') = '';
// END

export const prevent_empty_userfields_INS: TriggerHook<"userfield_values", "INSERT"> = stubHook(
  {
    name: "prevent_empty_userfields_INS",
    table: "userfield_values",
    timing: "AFTER",
    event: "INSERT",
  },
  "P2-02",
);
