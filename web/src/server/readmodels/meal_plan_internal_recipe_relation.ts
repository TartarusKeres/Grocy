// Owner WP: P2-12
// Legacy view `meal_plan_internal_recipe_relation` (final definition in migrations/0217.sql).
// Stub created by P1-02: Not implemented (WP P2-12)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW meal_plan_internal_recipe_relation
// AS
//
// -- Relation between a meal plan (day) and the corresponding internal recipe(s)
//
// SELECT mp.day, r.id AS recipe_id
// FROM meal_plan mp
// JOIN recipes r
//   ON r.name = CAST(mp.day AS TEXT)
//   AND r.type = 'mealplan-day'
//
// UNION
//
// SELECT mp.day, r.id AS recipe_id
// FROM meal_plan mp
// JOIN recipes r
//   ON r.name = LTRIM(STRFTIME('%Y-%W', mp.day), '0')
//   AND r.type = 'mealplan-week'
//
// UNION
//
// SELECT mp.day, r.id AS recipe_id
// FROM meal_plan mp
// JOIN recipes r
//   ON r.name = CAST(mp.day AS TEXT) || '#' || CAST(mp.id AS TEXT)
//   AND r.type = 'mealplan-shadow'

export const meal_plan_internal_recipe_relation: ReadModel<
  ViewRow<"meal_plan_internal_recipe_relation">
> = stubReadModel("meal_plan_internal_recipe_relation", "P2-12");
