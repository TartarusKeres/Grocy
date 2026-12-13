// Owner WP: P2-10
// Legacy trigger `prevent_self_nested_recipes_UPD` on `recipes_nestings`: BEFORE UPDATE, fire order 2, RAISE(ABORT) (final definition in migrations/0254.sql).
import "server-only";

import { ConstraintError, type TriggerHook } from "@/server/contracts";
import { stored } from "@/server/services/products";
import { sqlEquals } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_self_nested_recipes_UPD BEFORE UPDATE ON recipes_nestings
// BEGIN
// SELECT CASE WHEN((
//   SELECT 1
//   FROM recipes_nestings
//   WHERE NEW.recipe_id = NEW.includes_recipe_id
//   )
//   NOTNULL) THEN RAISE(ABORT, 'Recursive nested recipe detected') END;
// END

/**
 * Legacy quirk kept: the subquery reads `FROM recipes_nestings`, so a self nesting is only
 * rejected while the table has at least one row (decision `p2-10-recipe-resolution`).
 */
export const prevent_self_nested_recipes_UPD: TriggerHook<"recipes_nestings", "UPDATE"> = {
  name: "prevent_self_nested_recipes_UPD",
  table: "recipes_nestings",
  timing: "BEFORE",
  event: "UPDATE",
  async run(ctx, NEW) {
    if (!sqlEquals(stored(NEW.recipe_id), stored(NEW.includes_recipe_id))) return;
    if ((await ctx.repository.count("recipes_nestings")) > 0) {
      throw new ConstraintError("Recursive nested recipe detected");
    }
  },
};
