// Owner WP: P2-13
// Legacy view `chores_execution_users_statistics` (final definition in migrations/0083.sql).
// Stub created by P1-02: Not implemented (WP P2-13)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW chores_execution_users_statistics
// AS
// SELECT
//   c.id AS id, -- Dummy, LessQL needs an id column
//   c.id AS chore_id,
//   caur.user_id AS user_id,
//   (SELECT COUNT(1) FROM chores_log WHERE chore_id = c.id AND done_by_user_id = caur.user_id AND undone = 0) AS execution_count
// FROM chores c
// JOIN chores_assigned_users_resolved caur
//   ON c.id = caur.chore_id
// GROUP BY c.id, caur.user_id

export const chores_execution_users_statistics: ReadModel<
  ViewRow<"chores_execution_users_statistics">
> = stubReadModel("chores_execution_users_statistics", "P2-13");
