// Owner WP: P2-04
// Legacy trigger `prevent_self_referenced_parent_product_INS` on `products`: AFTER INSERT, fire order 1, RAISE(ABORT) (final definition in migrations/0257.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_self_referenced_parent_product_INS AFTER INSERT ON products
// BEGIN
// SELECT CASE WHEN((
//   SELECT 1
//   FROM products p
//   WHERE p.id = NEW.id
//     AND p.id = p.parent_product_id
//   )
//   NOTNULL) THEN RAISE(ABORT, 'A product cannot reference itself as a parent product') END;
// END

export const prevent_self_referenced_parent_product_INS: TriggerHook<"products", "INSERT"> =
  stubHook(
    {
      name: "prevent_self_referenced_parent_product_INS",
      table: "products",
      timing: "AFTER",
      event: "INSERT",
    },
    "P2-04",
  );
