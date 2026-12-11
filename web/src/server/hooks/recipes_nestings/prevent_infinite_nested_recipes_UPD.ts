// Owner WP: P2-10
// Legacy trigger `prevent_infinite_nested_recipes_UPD` on `recipes_nestings`: BEFORE UPDATE, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
// Stub created by P1-02: Not implemented (WP P2-10)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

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

export const prevent_infinite_nested_recipes_UPD: TriggerHook<"recipes_nestings", "UPDATE"> =
  stubHook(
    {
      name: "prevent_infinite_nested_recipes_UPD",
      table: "recipes_nestings",
      timing: "BEFORE",
      event: "UPDATE",
    },
    "P2-10",
  );
