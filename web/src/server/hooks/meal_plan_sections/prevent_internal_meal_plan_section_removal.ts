// Owner WP: P2-12
// Legacy trigger `prevent_internal_meal_plan_section_removal` on `meal_plan_sections`: BEFORE DELETE, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
// Stub created by P1-02: Not implemented (WP P2-12)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_internal_meal_plan_section_removal BEFORE DELETE ON meal_plan_sections
// BEGIN
//   SELECT CASE WHEN((
//     SELECT 1
//     FROM meal_plan_sections
//     WHERE id = OLD.id
//       AND id = -1
//   ) NOTNULL) THEN RAISE(ABORT, 'This is an internally used/required default section and therefore can''t be deleted') END;
// END

export const prevent_internal_meal_plan_section_removal: TriggerHook<
  "meal_plan_sections",
  "DELETE"
> = stubHook(
  {
    name: "prevent_internal_meal_plan_section_removal",
    table: "meal_plan_sections",
    timing: "BEFORE",
    event: "DELETE",
  },
  "P2-12",
);
