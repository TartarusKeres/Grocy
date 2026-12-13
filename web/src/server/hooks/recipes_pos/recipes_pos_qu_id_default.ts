// Owner WP: P2-10
// Legacy trigger `recipes_pos_qu_id_default` on `recipes_pos`: AFTER INSERT, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
import "server-only";

import { ConstraintError, type TriggerHook } from "@/server/contracts";
import { is } from "@/server/services/stock/queries/sql";
import { stored } from "@/server/services/products";
import {
  computeResolvedConversions,
  sqlEquals,
  sqlFilterValue,
} from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER recipes_pos_qu_id_default AFTER INSERT ON recipes_pos
// BEGIN
//   UPDATE recipes_pos
//   SET qu_id = (SELECT qu_id_stock FROM products where id = product_id)
//   WHERE id = NEW.id
//     AND IFNULL(qu_id, '') = '';
//
//   SELECT CASE WHEN((
//     SELECT 1
//     FROM recipes_pos rp
//     JOIN quantity_unit_conversions_resolved qucr
//       ON qucr.product_id = rp.product_id
//       AND qucr.to_qu_id = rp.qu_id
//     WHERE rp.id = NEW.id
//
//     UNION
//
//     -- only_check_single_unit_in_stock = 1 ingredients can have any QU
//     SELECT 1
//     FROM recipes_pos rp
//     WHERE rp.id = NEW.id
//       AND IFNULL(rp.only_check_single_unit_in_stock, 0) = 1
//   ) ISNULL) THEN RAISE(ABORT, 'Provided qu_id doesn''t have a related conversion for that product') END;
// END

export const recipes_pos_qu_id_default: TriggerHook<"recipes_pos", "INSERT"> = {
  name: "recipes_pos_qu_id_default",
  table: "recipes_pos",
  timing: "AFTER",
  event: "INSERT",
  async run(ctx, NEW) {
    const repo = ctx.repository;
    const id = sqlFilterValue(NEW.id);
    const before = await repo.findOne("recipes_pos", { id });
    if (!before) return;
    const quId = stored(before.qu_id);
    if (quId === null || quId === "") {
      const product = await repo.findOne("products", {
        id: sqlFilterValue(stored(before.product_id)),
      });
      await repo.update(
        "recipes_pos",
        { id },
        { qu_id: (product ? stored(product.qu_id_stock) : null) as never },
      );
    }

    const rp = await repo.findOne("recipes_pos", { id });
    if (!rp) return;
    // only_check_single_unit_in_stock = 1 ingredients can have any QU
    if (is(stored(rp.only_check_single_unit_in_stock ?? null) ?? 0, 1)) return;
    const conversions = await computeResolvedConversions(repo);
    const related = conversions.some(
      (c) =>
        sqlEquals(c.product_id, stored(rp.product_id)) && sqlEquals(c.to_qu_id, stored(rp.qu_id)),
    );
    if (!related) {
      throw new ConstraintError(
        "Provided qu_id doesn't have a related conversion for that product",
      );
    }
  },
};
