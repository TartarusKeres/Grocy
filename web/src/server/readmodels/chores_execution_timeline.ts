// Owner WP: P2-13
// Legacy view `chores_execution_timeline` (final definition in migrations/0167.sql).
// Stub created by P1-02: Not implemented (WP P2-13)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW chores_execution_timeline
// AS
//
// SELECT
//   cl.chore_id,
//   cl.tracked_time,
//   (SELECT tracked_time FROM chores_log WHERE chore_id = cl.chore_id AND undone = 0 AND tracked_time < cl.tracked_time ORDER BY tracked_time DESC LIMIT 1) AS tracked_time_before,
//   CAST((JULIANDAY(cl.tracked_time) - JULIANDAY((SELECT tracked_time FROM chores_log WHERE chore_id = cl.chore_id AND undone = 0 AND tracked_time < cl.tracked_time ORDER BY tracked_time DESC LIMIT 1))) * 24 AS INT) AS frequency_hours
// FROM chores_log cl
// WHERE cl.undone = 0

export const chores_execution_timeline: ReadModel<ViewRow<"chores_execution_timeline">> =
  stubReadModel("chores_execution_timeline", "P2-13");
