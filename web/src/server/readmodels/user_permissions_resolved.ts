// Owner WP: P1-09
// Legacy view `user_permissions_resolved` (final definition in migrations/0110.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";

import {
  applyReadModelOptions,
  computePermissionTree,
  computeUserPermissionsResolved,
  loadPermissionTables,
} from "../auth/permission-views";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW user_permissions_resolved
// AS
// SELECT
//   u.id AS id, -- Dummy for LessQL
//   u.id AS user_id,
//   pt.name AS permission_name
// FROM permission_tree pt, users u
// WHERE pt.id IN (SELECT permission_id FROM user_permissions sub_up WHERE sub_up.user_id = u.id)

/** Port of the view `user_permissions_resolved` (computed in TypeScript, SQLite row order). */
export const user_permissions_resolved: ReadModel<ViewRow<"user_permissions_resolved">> = {
  name: "user_permissions_resolved",
  columns: VIEW_SCHEMA.user_permissions_resolved.map((c) => c.name),
  async query(ctx, options) {
    const { hierarchy, userIds, userPermissions } = await loadPermissionTables(ctx);
    const rows = computeUserPermissionsResolved(
      computePermissionTree(hierarchy),
      userIds,
      userPermissions,
    );
    return applyReadModelOptions<ViewRow<"user_permissions_resolved">>(
      "user_permissions_resolved",
      rows,
      options,
    );
  },
};
