// Owner WP: P2-10
// Legacy view `recipes_nestings_resolved` (final definition in migrations/0243.sql).
// Stub created by P1-02: Not implemented (WP P2-10)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const recipes_nestings_resolved: ReadModel<ViewRow<"recipes_nestings_resolved">> =
  stubReadModel("recipes_nestings_resolved", "P2-10");
