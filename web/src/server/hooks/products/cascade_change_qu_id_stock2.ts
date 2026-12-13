// Owner WP: P2-04
// Legacy trigger `cascade_change_qu_id_stock2` on `products`: AFTER UPDATE, fire order 4, has WHEN clause (final definition in migrations/0214.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import {
  findResolvedFactor,
  sqlDivide,
  sqlMultiply,
  sqlNotEquals,
} from "@/server/services/products";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER cascade_change_qu_id_stock2 AFTER UPDATE ON products WHEN NEW.qu_id_stock != OLD.qu_id_stock
// BEGIN
//   -- See also the trigger "cascade_change_qu_id_stock BEFORE UPDATE ON products"
//   -- This here applies the needed changes to the products table itself only AFTER the update
//
//   UPDATE products
//   SET quick_consume_amount = quick_consume_amount * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0),
//   quick_open_amount = quick_open_amount * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0),
//   calories = calories / IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0),
//   tare_weight = tare_weight * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0)
//   WHERE id = NEW.id;
// END

export const cascade_change_qu_id_stock2: TriggerHook<"products", "UPDATE"> = {
  name: "cascade_change_qu_id_stock2",
  table: "products",
  timing: "AFTER",
  event: "UPDATE",
  when: (_ctx, NEW, OLD) => sqlNotEquals(NEW.qu_id_stock, OLD.qu_id_stock),
  async run(ctx, NEW, OLD) {
    const conversion = await findResolvedFactor(
      ctx.repository,
      NEW.id,
      OLD.qu_id_stock,
      NEW.qu_id_stock,
    );
    const factor = conversion?.factor ?? 1.0;
    await ctx.repository.update("products", { id: NEW.id }, (row) => ({
      quick_consume_amount: sqlMultiply(row.quick_consume_amount, factor) as never,
      quick_open_amount: sqlMultiply(row.quick_open_amount, factor) as never,
      calories: sqlDivide(row.calories, factor),
      tare_weight: sqlMultiply(row.tare_weight, factor) as never,
    }));
  },
};
