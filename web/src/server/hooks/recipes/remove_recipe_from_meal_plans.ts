// Owner WP: P2-10
// Legacy trigger `remove_recipe_from_meal_plans` on `recipes`: AFTER DELETE, fire order 2 (final definition in migrations/0089.sql).
// Stub created by P1-02: Not implemented (WP P2-10)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER remove_recipe_from_meal_plans AFTER DELETE ON recipes
// BEGIN
//   DELETE FROM meal_plan
//   WHERE recipe_id = OLD.id;
// END

export const remove_recipe_from_meal_plans: TriggerHook<"recipes", "DELETE"> = stubHook(
  { name: "remove_recipe_from_meal_plans", table: "recipes", timing: "AFTER", event: "DELETE" },
  "P2-10",
);
