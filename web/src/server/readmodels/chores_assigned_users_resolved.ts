// Owner WP: P2-13
// Legacy view `chores_assigned_users_resolved` (final definition in migrations/0124.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { choresAssignedUsersResolved, loadChoreData } from "@/server/services/chores/views";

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

type Row = ViewRow<"chores_assigned_users_resolved">;

/** Port of the view `chores_assigned_users_resolved` (computed in TypeScript, `@/server/services/chores/views`). */
export const chores_assigned_users_resolved: ReadModel<Row> = {
  name: "chores_assigned_users_resolved",
  columns: VIEW_SCHEMA.chores_assigned_users_resolved.map((c) => c.name),
  async query(ctx, options) {
    const d = await loadChoreData(createRepository(ctx, { raw: true }));
    const rows = choresAssignedUsersResolved(d);
    return applyReadModelOptions<Row>(
      "chores_assigned_users_resolved",
      rows as unknown as Row[],
      options,
    );
  },
};
