// Owner WP: P2-04
// Legacy trigger `cascade_change_qu_id_stock` on `products`: BEFORE UPDATE, fire order 1, has WHEN clause, RAISE(ABORT) (final definition in migrations/0254.sql).
import "server-only";

import { ConstraintError, type TriggerHook } from "@/server/contracts";
import {
  findResolvedFactor,
  sqlDivide,
  sqlMultiply,
  sqlNotEquals,
} from "@/server/services/products";
import { sqlFilterValue } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER cascade_change_qu_id_stock BEFORE UPDATE ON products WHEN NEW.qu_id_stock != OLD.qu_id_stock
// BEGIN
//   -- All amounts anywhere are related to the products stock QU,
//   -- so apply the appropriate unit conversion to all amounts everywhere on change
//   -- (and enforce that such a conversion need to exist when the product was once added to stock)
//
//   SELECT CASE WHEN((
//     SELECT 1
//     FROM quantity_unit_conversions_resolved
//     WHERE product_id = NEW.id
//       AND from_qu_id = OLD.qu_id_stock
//       AND to_qu_id = NEW.qu_id_stock
//   ) ISNULL)
//   AND
//   ((
//         SELECT 1
//         FROM stock_log
//     WHERE product_id = NEW.id
//       AND NEW.qu_id_stock != OLD.qu_id_stock
//     ) NOTNULL) THEN RAISE(ABORT, 'qu_id_stock can only be changed when a corresponding QU conversion (old QU => new QU) exists when the product was once added to stock') END;
//
//   UPDATE chores
//   SET product_amount = product_amount * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0)
//   WHERE product_id = NEW.id;
//
//   UPDATE meal_plan
//   SET product_amount = product_amount * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0)
//   WHERE type = 'product'
//     AND product_id = NEW.id;
//
//   UPDATE recipes_pos
//   SET amount = amount * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0)
//   WHERE product_id = NEW.id;
//
//   UPDATE shopping_list
//   SET amount = amount * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0)
//   WHERE product_id = NEW.id
//     AND product_id IS NOT NULL;
//
//   UPDATE stock
//   SET amount = amount * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0),
//   price = price / IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0)
//   WHERE product_id = NEW.id;
//
//   UPDATE stock_log
//   SET amount = amount * IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0),
//   price = price / IFNULL((SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = NEW.id AND from_qu_id = OLD.qu_id_stock AND to_qu_id = NEW.qu_id_stock LIMIT 1), 1.0)
//   WHERE product_id = NEW.id;
// END

export const cascade_change_qu_id_stock: TriggerHook<"products", "UPDATE"> = {
  name: "cascade_change_qu_id_stock",
  table: "products",
  timing: "BEFORE",
  event: "UPDATE",
  when: (_ctx, NEW, OLD) => sqlNotEquals(NEW.qu_id_stock, OLD.qu_id_stock),
  async run(ctx, NEW, OLD) {
    const repo = ctx.repository;
    // The 14 subqueries all read the same view row: none of the updated tables feeds the view.
    const conversion = await findResolvedFactor(repo, NEW.id, OLD.qu_id_stock, NEW.qu_id_stock);
    const productId = sqlFilterValue(NEW.id);
    if (!conversion && (await repo.count("stock_log", { product_id: productId })) > 0) {
      throw new ConstraintError(
        "qu_id_stock can only be changed when a corresponding QU conversion (old QU => new QU) exists when the product was once added to stock",
      );
    }
    const factor = conversion?.factor ?? 1.0;

    await repo.update("chores", { product_id: productId }, (row) => ({
      product_amount: sqlMultiply(row.product_amount, factor),
    }));
    await repo.update("meal_plan", { type: "product", product_id: productId }, (row) => ({
      product_amount: sqlMultiply(row.product_amount, factor),
    }));
    await repo.update("recipes_pos", { product_id: productId }, (row) => ({
      amount: sqlMultiply(row.amount, factor) as never,
    }));
    await repo.update("shopping_list", { product_id: productId }, (row) => ({
      amount: sqlMultiply(row.amount, factor) as never,
    }));
    await repo.update("stock", { product_id: productId }, (row) => ({
      amount: sqlMultiply(row.amount, factor) as never,
      price: sqlDivide(row.price, factor),
    }));
    await repo.update("stock_log", { product_id: productId }, (row) => ({
      amount: sqlMultiply(row.amount, factor) as never,
      price: sqlDivide(row.price, factor),
    }));
  },
};
