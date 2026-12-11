// Owner WP: P2-13
// Legacy view `chores_assigned_users_resolved` (final definition in migrations/0124.sql).
// Stub created by P1-02: Not implemented (WP P2-13)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW chores_assigned_users_resolved
// AS
// SELECT
//   c.id AS chore_id,
//   u.id AS user_id
// FROM chores c
// JOIN users u
//   ON ',' || c.assignment_config || ',' LIKE '%,' || CAST(u.id AS TEXT) || ',%'
// WHERE c.active = 1

export const chores_assigned_users_resolved: ReadModel<ViewRow<"chores_assigned_users_resolved">> =
  stubReadModel("chores_assigned_users_resolved", "P2-13");
