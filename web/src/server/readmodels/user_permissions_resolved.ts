// Owner WP: P1-09
// Legacy view `user_permissions_resolved` (final definition in migrations/0110.sql).
// Stub created by P1-02: Not implemented (WP P1-09)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const user_permissions_resolved: ReadModel<ViewRow<"user_permissions_resolved">> =
  stubReadModel("user_permissions_resolved", "P1-09");
