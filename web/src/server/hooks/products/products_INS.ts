// Owner WP: P2-03
// Legacy trigger `products_INS` on `products`: AFTER INSERT, fire order 3 (final definition in migrations/0225.sql).
// Stub created by P1-02: Not implemented (WP P2-03)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER products_INS AFTER INSERT ON products
// BEGIN
//   -- Update quantity_unit_conversions_resolved cache
//   DELETE FROM cache__quantity_unit_conversions_resolved
//   WHERE product_id = NEW.id;
//
//   INSERT INTO cache__quantity_unit_conversions_resolved
//     (product_id, from_qu_id, from_qu_name, from_qu_name_plural, to_qu_id, to_qu_name, to_qu_name_plural, factor, path)
//   SELECT product_id, from_qu_id, from_qu_name, from_qu_name_plural, to_qu_id, to_qu_name, to_qu_name_plural, factor, path
//   FROM quantity_unit_conversions_resolved
//   WHERE product_id = NEW.id;
// END

export const products_INS: TriggerHook<"products", "INSERT"> = stubHook(
  { name: "products_INS", table: "products", timing: "AFTER", event: "INSERT" },
  "P2-03",
);
