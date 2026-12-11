// Owner WP: P2-03
// Legacy trigger `qu_conversions_custom_constraint_INS` on `quantity_unit_conversions`: BEFORE INSERT, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
// Stub created by P1-02: Not implemented (WP P2-03)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER qu_conversions_custom_constraint_INS BEFORE INSERT ON quantity_unit_conversions
// BEGIN
//   /*
//     Necessary because unique constraints don''t include NULL values in SQLite
//   */
// SELECT CASE WHEN((
//   SELECT 1
//   FROM quantity_unit_conversions
//   WHERE from_qu_id = NEW.from_qu_id
//     AND to_qu_id = NEW.to_qu_id
//     AND IFNULL(product_id, 0) = IFNULL(NEW.product_id, 0)
//   )
//   NOTNULL) THEN RAISE(ABORT, 'QU conversion already exists') END;
// END

export const qu_conversions_custom_constraint_INS: TriggerHook<
  "quantity_unit_conversions",
  "INSERT"
> = stubHook(
  {
    name: "qu_conversions_custom_constraint_INS",
    table: "quantity_unit_conversions",
    timing: "BEFORE",
    event: "INSERT",
  },
  "P2-03",
);
