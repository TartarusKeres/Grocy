// Owner WP: P2-13
// Legacy view `chores_execution_users_statistics` (final definition in migrations/0083.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { choresExecutionUsersStatistics, loadChoreData } from "@/server/services/chores/views";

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

type Row = ViewRow<"chores_execution_users_statistics">;

/** Port of the view `chores_execution_users_statistics` (computed in TypeScript, `@/server/services/chores/views`). */
export const chores_execution_users_statistics: ReadModel<Row> = {
  name: "chores_execution_users_statistics",
  columns: VIEW_SCHEMA.chores_execution_users_statistics.map((c) => c.name),
  async query(ctx, options) {
    const d = await loadChoreData(createRepository(ctx, { raw: true }));
    const rows = choresExecutionUsersStatistics(d);
    return applyReadModelOptions<Row>(
      "chores_execution_users_statistics",
      rows as unknown as Row[],
      options,
    );
  },
};
