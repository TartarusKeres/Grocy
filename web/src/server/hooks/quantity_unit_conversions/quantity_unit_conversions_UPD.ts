// Owner WP: P2-03
// Legacy trigger `quantity_unit_conversions_UPD` on `quantity_unit_conversions`: AFTER UPDATE, fire order 1 (final definition in migrations/0225.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import {
  inverseFactor,
  refreshUnitConversionCache,
  ifNullFilter,
  sqlFilterValue,
} from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER quantity_unit_conversions_UPD AFTER UPDATE ON quantity_unit_conversions
// BEGIN
//   -- Update the inverse QU conversion
//   UPDATE quantity_unit_conversions
//   SET factor = 1 / IFNULL(NEW.factor, 1),
//   from_qu_id = NEW.to_qu_id,
//   to_qu_id = NEW.from_qu_id
//   WHERE from_qu_id = OLD.to_qu_id
//     AND to_qu_id = OLD.from_qu_id
//     AND IFNULL(product_id, -1) = IFNULL(NEW.product_id, -1);
//
//   -- Update quantity_unit_conversions_resolved cache
//   DELETE FROM cache__quantity_unit_conversions_resolved
//   WHERE path LIKE '%/' || NEW.to_qu_id || '/%'
//     OR path LIKE '%/' || NEW.from_qu_id || '/%';
//
//   INSERT INTO cache__quantity_unit_conversions_resolved
//     (product_id, from_qu_id, from_qu_name, from_qu_name_plural, to_qu_id, to_qu_name, to_qu_name_plural, factor, path)
//   SELECT product_id, from_qu_id, from_qu_name, from_qu_name_plural, to_qu_id, to_qu_name, to_qu_name_plural, factor, path
//   FROM quantity_unit_conversions_resolved
//   WHERE path LIKE '%/' || NEW.to_qu_id || '/%'
//     OR path LIKE '%/' || NEW.from_qu_id || '/%';
// END

export const quantity_unit_conversions_UPD: TriggerHook<"quantity_unit_conversions", "UPDATE"> = {
  name: "quantity_unit_conversions_UPD",
  table: "quantity_unit_conversions",
  timing: "AFTER",
  event: "UPDATE",
  async run(ctx, NEW, OLD) {
    // Update the inverse QU conversion
    await ctx.repository.update(
      "quantity_unit_conversions",
      {
        from_qu_id: sqlFilterValue(OLD.to_qu_id),
        to_qu_id: sqlFilterValue(OLD.from_qu_id),
        product_id: ifNullFilter(NEW.product_id, -1),
      },
      {
        factor: inverseFactor(NEW.factor) as number,
        from_qu_id: NEW.to_qu_id,
        to_qu_id: NEW.from_qu_id,
      },
    );
    // Update quantity_unit_conversions_resolved cache
    await refreshUnitConversionCache(ctx.repository, NEW.to_qu_id, NEW.from_qu_id);
  },
};
