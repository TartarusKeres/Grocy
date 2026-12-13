// Owner WP: P2-12
// Legacy view `meal_plan_internal_recipe_relation` (final definition in migrations/0217.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeMealPlanInternalRecipeRelation } from "@/server/services/meal-plan/relation";
import { emptyToNull } from "@/server/services/quantity-units";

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

type Row = ViewRow<"meal_plan_internal_recipe_relation">;

/** Port of the view `meal_plan_internal_recipe_relation` (meal plan day → internal recipes). */
export const meal_plan_internal_recipe_relation: ReadModel<Row> = {
  name: "meal_plan_internal_recipe_relation",
  columns: VIEW_SCHEMA.meal_plan_internal_recipe_relation.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeMealPlanInternalRecipeRelation(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>(
      "meal_plan_internal_recipe_relation",
      rows.map((r) => ({ day: emptyToNull(r.day), recipe_id: r.recipe_id })) as unknown as Row[],
      options,
    );
  },
};
