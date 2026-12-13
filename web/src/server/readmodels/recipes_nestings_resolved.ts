// Owner WP: P2-10
// Legacy view `recipes_nestings_resolved` (final definition in migrations/0243.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { computeRecipesNestingsResolved } from "@/server/services/recipes/resolution";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW recipes_nestings_resolved
// AS
// WITH RECURSIVE r1(recipe_id, includes_recipe_id, includes_servings, level)
// AS (
//   SELECT
//     id AS recipe_id,
//     id AS includes_recipe_id,
//     1 AS includes_servings,
//     0 AS level
//   FROM recipes
//
//   UNION ALL
//
//   SELECT
//     rn.recipe_id,
//     r1.includes_recipe_id,
//     rn.servings * r1.includes_servings AS includes_servings,
//     r1.level + 1 AS level
//   FROM recipes_nestings rn, r1 r1
//   WHERE rn.includes_recipe_id = r1.recipe_id
// )
// SELECT
//   *,
//   1 AS id -- Dummy, LessQL needs an id column
// FROM r1

type Row = ViewRow<"recipes_nestings_resolved">;

/** Port of the view `recipes_nestings_resolved` (recursive recipe nestings with servings). */
export const recipes_nestings_resolved: ReadModel<Row> = {
  name: "recipes_nestings_resolved",
  columns: VIEW_SCHEMA.recipes_nestings_resolved.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeRecipesNestingsResolved(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>(
      "recipes_nestings_resolved",
      rows as unknown as Row[],
      options,
    );
  },
};
