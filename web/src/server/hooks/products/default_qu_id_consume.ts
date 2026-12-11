// Owner WP: P2-04
// Legacy trigger `default_qu_id_consume` on `products`: AFTER INSERT, fire order 5 (final definition in migrations/0210.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER default_qu_id_consume AFTER INSERT ON products
// BEGIN
//   UPDATE products
//   SET qu_id_consume = qu_id_stock
//   WHERE id = NEW.id
//     AND IFNULL(qu_id_consume, 0) = 0;
// END

export const default_qu_id_consume: TriggerHook<"products", "INSERT"> = stubHook(
  { name: "default_qu_id_consume", table: "products", timing: "AFTER", event: "INSERT" },
  "P2-04",
);
