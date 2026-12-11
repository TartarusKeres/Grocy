// Owner WP: P2-04
// Legacy trigger `default_qu_UPD` on `product_barcodes`: AFTER UPDATE, fire order 1 (final definition in migrations/0170.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER default_qu_UPD AFTER UPDATE ON product_barcodes
// BEGIN
//   UPDATE product_barcodes
//   SET qu_id = (SELECT qu_id_stock FROM products WHERE id = product_barcodes.product_id)
//   WHERE id = NEW.id
//     AND IFNULL(qu_id, 0) = 0;
// END

export const default_qu_UPD: TriggerHook<"product_barcodes", "UPDATE"> = stubHook(
  { name: "default_qu_UPD", table: "product_barcodes", timing: "AFTER", event: "UPDATE" },
  "P2-04",
);
