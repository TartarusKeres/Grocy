// Owner WP: P2-03
// Legacy trigger `quantity_unit_conversions_INS` on `quantity_unit_conversions`: AFTER INSERT, fire order 1 (final definition in migrations/0225.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { inverseFactor, refreshUnitConversionCache } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER quantity_unit_conversions_INS AFTER INSERT ON quantity_unit_conversions
// BEGIN
//   -- Create the inverse QU conversion
//   INSERT OR REPLACE INTO quantity_unit_conversions
//     (from_qu_id, to_qu_id, factor, product_id)
//   VALUES
//     (NEW.to_qu_id, NEW.from_qu_id, 1 / IFNULL(NEW.factor, 1), NEW.product_id);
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

export const quantity_unit_conversions_INS: TriggerHook<"quantity_unit_conversions", "INSERT"> = {
  name: "quantity_unit_conversions_INS",
  table: "quantity_unit_conversions",
  timing: "AFTER",
  event: "INSERT",
  async run(ctx, NEW) {
    // Create the inverse QU conversion
    await ctx.repository.insertOrReplace("quantity_unit_conversions", {
      from_qu_id: NEW.to_qu_id,
      to_qu_id: NEW.from_qu_id,
      factor: inverseFactor(NEW.factor) as number, // NULL fails NOT NULL, as in SQLite
      product_id: NEW.product_id,
    });
    // Update quantity_unit_conversions_resolved cache
    await refreshUnitConversionCache(ctx.repository, NEW.to_qu_id, NEW.from_qu_id);
  },
};
