// Owner WP: P2-10
// Legacy trigger `recipes_desired_servings_default` on `recipes`: AFTER INSERT, fire order 1 (final definition in migrations/0237.sql).
// Stub created by P1-02: Not implemented (WP P2-10)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER recipes_desired_servings_default AFTER INSERT ON recipes
// BEGIN
//   UPDATE recipes
//   SET desired_servings = base_servings
//   WHERE id = NEW.id;
// END

export const recipes_desired_servings_default: TriggerHook<"recipes", "INSERT"> = stubHook(
  { name: "recipes_desired_servings_default", table: "recipes", timing: "AFTER", event: "INSERT" },
  "P2-10",
);
