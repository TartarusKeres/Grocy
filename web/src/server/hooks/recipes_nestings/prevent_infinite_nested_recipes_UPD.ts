// Owner WP: P2-10
// Legacy trigger `prevent_infinite_nested_recipes_UPD` on `recipes_nestings`: BEFORE UPDATE, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
import "server-only";

import { ConstraintError, type TriggerHook } from "@/server/contracts";
import { stored } from "@/server/services/products";
import { nestingWouldRecurse } from "@/server/services/recipes/resolution";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_infinite_nested_recipes_UPD BEFORE UPDATE ON recipes_nestings
// BEGIN
//     SELECT CASE WHEN((
//         SELECT 1
//         FROM recipes_nestings_resolved rnr
//         WHERE NEW.recipe_id = rnr.includes_recipe_id
//             AND NEW.includes_recipe_id = rnr.recipe_id
//     ) NOTNULL) THEN RAISE(ABORT, 'Recursive nested recipe detected') END;
// END

export const prevent_infinite_nested_recipes_UPD: TriggerHook<"recipes_nestings", "UPDATE"> = {
  name: "prevent_infinite_nested_recipes_UPD",
  table: "recipes_nestings",
  timing: "BEFORE",
  event: "UPDATE",
  async run(ctx, NEW) {
    if (
      await nestingWouldRecurse(
        ctx.repository,
        stored(NEW.recipe_id),
        stored(NEW.includes_recipe_id),
      )
    ) {
      throw new ConstraintError("Recursive nested recipe detected");
    }
  },
};
