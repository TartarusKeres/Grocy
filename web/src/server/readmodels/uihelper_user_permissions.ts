// Owner WP: P1-09
// Legacy view `uihelper_user_permissions` (final definition in migrations/0110.sql).
// Stub created by P1-02: Not implemented (WP P1-09)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const uihelper_user_permissions: ReadModel<ViewRow<"uihelper_user_permissions">> =
  stubReadModel("uihelper_user_permissions", "P1-09");
