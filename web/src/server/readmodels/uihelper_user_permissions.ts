// Owner WP: P1-09
// Legacy view `uihelper_user_permissions` (final definition in migrations/0110.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";

import {
  applyReadModelOptions,
  computePermissionTree,
  computeUihelperUserPermissions,
  computeUserPermissionsResolved,
  loadPermissionTables,
} from "../auth/permission-views";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW uihelper_user_permissions
// AS
// SELECT
//   ph.id AS id,
//   u.id AS user_id,
//   ph.name AS permission_name,
//   ph.id AS permission_id,
//   (ph.name IN (
//       SELECT pc.permission_name
//       FROM user_permissions_resolved pc
//       WHERE pc.user_id = u.id
//     )
//   ) AS has_permission,
//   ph.parent AS parent
// FROM users u, permission_hierarchy ph

/** Port of the view `uihelper_user_permissions` (computed in TypeScript, SQLite row order). */
export const uihelper_user_permissions: ReadModel<ViewRow<"uihelper_user_permissions">> = {
  name: "uihelper_user_permissions",
  columns: VIEW_SCHEMA.uihelper_user_permissions.map((c) => c.name),
  async query(ctx, options) {
    const { hierarchy, userIds, userPermissions } = await loadPermissionTables(ctx);
    const resolved = computeUserPermissionsResolved(
      computePermissionTree(hierarchy),
      userIds,
      userPermissions,
    );
    const rows = computeUihelperUserPermissions(hierarchy, resolved, userIds);
    return applyReadModelOptions<ViewRow<"uihelper_user_permissions">>(
      "uihelper_user_permissions",
      rows,
      options,
    );
  },
};
