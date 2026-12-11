// Owner WP: P2-03
// Legacy trigger `quantity_unit_conversions_DEL` on `quantity_unit_conversions`: AFTER DELETE, fire order 1 (final definition in migrations/0225.sql).
// Stub created by P1-02: Not implemented (WP P2-03)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER quantity_unit_conversions_DEL AFTER DELETE ON quantity_unit_conversions
// BEGIN
//   -- Delete the inverse QU conversion
//   DELETE FROM quantity_unit_conversions
//   WHERE from_qu_id = OLD.to_qu_id
//     AND to_qu_id = OLD.from_qu_id
//     AND IFNULL(product_id, -1) = IFNULL(OLD.product_id, -1);
//
//   -- Update quantity_unit_conversions_resolved cache
//   DELETE FROM cache__quantity_unit_conversions_resolved
//   WHERE path LIKE '%/' || OLD.to_qu_id || '/%'
//     OR path LIKE '%/' || OLD.from_qu_id || '/%';
//
//   INSERT INTO cache__quantity_unit_conversions_resolved
//     (product_id, from_qu_id, from_qu_name, from_qu_name_plural, to_qu_id, to_qu_name, to_qu_name_plural, factor, path)
//   SELECT product_id, from_qu_id, from_qu_name, from_qu_name_plural, to_qu_id, to_qu_name, to_qu_name_plural, factor, path
//   FROM quantity_unit_conversions_resolved
//   WHERE path LIKE '%/' || OLD.to_qu_id || '/%'
//     OR path LIKE '%/' || OLD.from_qu_id || '/%';
// END

export const quantity_unit_conversions_DEL: TriggerHook<"quantity_unit_conversions", "DELETE"> =
  stubHook(
    {
      name: "quantity_unit_conversions_DEL",
      table: "quantity_unit_conversions",
      timing: "AFTER",
      event: "DELETE",
    },
    "P2-03",
  );
