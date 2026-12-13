// Owner WP: P2-10
// Legacy trigger `recipes_desired_servings_default` on `recipes`: AFTER INSERT, fire order 1 (final definition in migrations/0237.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stored } from "@/server/services/products";
import { sqlFilterValue } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER recipes_desired_servings_default AFTER INSERT ON recipes
// BEGIN
//   UPDATE recipes
//   SET desired_servings = base_servings
//   WHERE id = NEW.id;
// END

export const recipes_desired_servings_default: TriggerHook<"recipes", "INSERT"> = {
  name: "recipes_desired_servings_default",
  table: "recipes",
  timing: "AFTER",
  event: "INSERT",
  async run(ctx, NEW) {
    await ctx.repository.update("recipes", { id: sqlFilterValue(NEW.id) }, (row) => ({
      desired_servings: stored(row.base_servings) as never,
    }));
  },
};
