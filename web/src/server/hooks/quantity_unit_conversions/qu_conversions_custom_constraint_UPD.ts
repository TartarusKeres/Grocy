// Owner WP: P2-03
// Legacy trigger `qu_conversions_custom_constraint_UPD` on `quantity_unit_conversions`: BEFORE UPDATE, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { assertConversionIsUnique } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER qu_conversions_custom_constraint_UPD BEFORE UPDATE ON quantity_unit_conversions
// BEGIN
//   /* This contains practically the same logic as the trigger qu_conversions_custom_constraint_INS */
//
//   /*
//     Necessary because unique constraints don''t include NULL values in SQLite
//   */
// SELECT CASE WHEN((
//   SELECT 1
//   FROM quantity_unit_conversions
//   WHERE from_qu_id = NEW.from_qu_id
//     AND to_qu_id = NEW.to_qu_id
//     AND IFNULL(product_id, 0) = IFNULL(NEW.product_id, 0)
//     AND id != NEW.id
//   )
//   NOTNULL) THEN RAISE(ABORT, 'QU conversion already exists') END;
// END

export const qu_conversions_custom_constraint_UPD: TriggerHook<
  "quantity_unit_conversions",
  "UPDATE"
> = {
  name: "qu_conversions_custom_constraint_UPD",
  table: "quantity_unit_conversions",
  timing: "BEFORE",
  event: "UPDATE",
  async run(ctx, NEW) {
    await assertConversionIsUnique(ctx.repository, NEW, true);
  },
};
