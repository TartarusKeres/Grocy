// Owner WP: P2-10
// Legacy trigger `cascade_recipe_removal` on `recipes`: AFTER DELETE, fire order 1 (final definition in migrations/0259.sql).
// Stub created by P1-02: Not implemented (WP P2-10)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER cascade_recipe_removal AFTER DELETE ON recipes
// BEGIN
//   DELETE FROM recipes_pos
//   WHERE recipe_id = OLD.id;
//
//   DELETE FROM recipes_nestings
//   WHERE recipe_id = OLD.id;
//
//   DELETE FROM userfield_values
//   WHERE object_id = OLD.id
//     AND field_id IN (SELECT id FROM userfields WHERE entity = 'recipes');
// END

export const cascade_recipe_removal: TriggerHook<"recipes", "DELETE"> = stubHook(
  { name: "cascade_recipe_removal", table: "recipes", timing: "AFTER", event: "DELETE" },
  "P2-10",
);
