// Owner WP: P2-03
// Legacy trigger `products_DELETE` on `products`: AFTER DELETE, fire order 1 (final definition in migrations/0225.sql).
// Stub created by P1-02: Not implemented (WP P2-03)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER products_DELETE AFTER DELETE ON products
// BEGIN
//   -- Update quantity_unit_conversions_resolved cache
//   DELETE FROM cache__quantity_unit_conversions_resolved
//   WHERE product_id = OLD.id;
// END

export const products_DELETE: TriggerHook<"products", "DELETE"> = stubHook(
  { name: "products_DELETE", table: "products", timing: "AFTER", event: "DELETE" },
  "P2-03",
);
