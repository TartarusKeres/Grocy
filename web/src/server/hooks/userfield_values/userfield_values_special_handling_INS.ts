// Owner WP: P2-02
// Legacy trigger `userfield_values_special_handling_INS` on `userfield_values`: AFTER INSERT, fire order 1 (final definition in migrations/0196.sql).
// Stub created by P1-02: Not implemented (WP P2-02)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER userfield_values_special_handling_INS AFTER INSERT ON userfield_values
// BEGIN
//   -- Entity stock:
//   -- object_id is the transaction_id on insert -> replace it by the corresponding stock_id
//   INSERT OR REPLACE INTO userfield_values
//     (field_id, object_id, value)
//   SELECT uv.field_id, sl.stock_id, uv.value
//   FROM userfield_values uv
//   JOIN stock_log sl
//     ON uv.object_id = sl.transaction_id
//     AND sl.transaction_type IN ('purchase', 'inventory-correction', 'stock-edit-new')
//   WHERE uv.field_id IN (SELECT id FROM userfields WHERE entity = 'stock')
//     AND uv.field_id = NEW.field_id
//     AND uv.object_id = NEW.object_id;
//
//   DELETE FROM userfield_values
//   WHERE field_id IN (SELECT id FROM userfields WHERE entity = 'stock')
//     AND field_id = NEW.field_id
//     AND object_id = NEW.object_id;
// END

export const userfield_values_special_handling_INS: TriggerHook<"userfield_values", "INSERT"> =
  stubHook(
    {
      name: "userfield_values_special_handling_INS",
      table: "userfield_values",
      timing: "AFTER",
      event: "INSERT",
    },
    "P2-02",
  );
