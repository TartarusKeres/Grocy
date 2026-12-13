// Owner WP: P2-13
// Legacy view `chores_execution_timeline` (final definition in migrations/0167.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { choresExecutionTimeline, loadChoreData } from "@/server/services/chores/views";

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

type Row = ViewRow<"chores_execution_timeline">;

/** Port of the view `chores_execution_timeline` (computed in TypeScript, `@/server/services/chores/views`). */
export const chores_execution_timeline: ReadModel<Row> = {
  name: "chores_execution_timeline",
  columns: VIEW_SCHEMA.chores_execution_timeline.map((c) => c.name),
  async query(ctx, options) {
    const d = await loadChoreData(createRepository(ctx, { raw: true }));
    const rows = choresExecutionTimeline(d);
    return applyReadModelOptions<Row>(
      "chores_execution_timeline",
      rows as unknown as Row[],
      options,
    );
  },
};
