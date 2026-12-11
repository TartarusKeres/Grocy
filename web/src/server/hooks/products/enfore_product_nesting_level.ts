// Owner WP: P2-04
// Legacy trigger `enfore_product_nesting_level` on `products`: BEFORE UPDATE, fire order 2, RAISE(ABORT) (final definition in migrations/0254.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER enfore_product_nesting_level BEFORE UPDATE ON products
// BEGIN
//   -- Currently only 1 level is supported
//     SELECT CASE WHEN((
//         SELECT 1
//         FROM products p
//         WHERE IFNULL(NEW.parent_product_id, '') != ''
//             AND IFNULL(parent_product_id, '') = NEW.id
//     ) NOTNULL) THEN RAISE(ABORT, 'Unsupported product nesting level detected (currently only 1 level is supported)') END;
// END

export const enfore_product_nesting_level: TriggerHook<"products", "UPDATE"> = stubHook(
  { name: "enfore_product_nesting_level", table: "products", timing: "BEFORE", event: "UPDATE" },
  "P2-04",
);
