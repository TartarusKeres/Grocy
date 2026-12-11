// Owner WP: P2-04
// Legacy trigger `enforce_parent_product_id_null_when_empty_UPD` on `products`: AFTER UPDATE, fire order 6 (final definition in migrations/0207.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER enforce_parent_product_id_null_when_empty_UPD AFTER UPDATE ON products
// BEGIN
//   UPDATE products
//   SET parent_product_id = NULL
//   WHERE id = NEW.id
//     AND IFNULL(parent_product_id, '') = '';
// END

export const enforce_parent_product_id_null_when_empty_UPD: TriggerHook<"products", "UPDATE"> =
  stubHook(
    {
      name: "enforce_parent_product_id_null_when_empty_UPD",
      table: "products",
      timing: "AFTER",
      event: "UPDATE",
    },
    "P2-04",
  );
