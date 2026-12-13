// Owner WP: P1-09
// Legacy view `permission_tree` (final definition in migrations/0110.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";

import {
  applyReadModelOptions,
  computePermissionTree,
  loadPermissionTables,
} from "../auth/permission-views";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW permission_tree
// AS
// WITH RECURSIVE perm AS (
//   SELECT id AS root, id AS child, name, parent
//   FROM permission_hierarchy
//   UNION
//   SELECT perm.root, ph.id, ph.name, ph.id
//   FROM permission_hierarchy ph, perm
//   WHERE ph.parent = perm.child
// )
// SELECT root AS id, name AS name
// FROM perm

/** Port of the view `permission_tree` (recursive: computed in TypeScript, SQLite row order). */
export const permission_tree: ReadModel<ViewRow<"permission_tree">> = {
  name: "permission_tree",
  columns: VIEW_SCHEMA.permission_tree.map((c) => c.name),
  async query(ctx, options) {
    const { hierarchy } = await loadPermissionTables(ctx);
    return applyReadModelOptions<ViewRow<"permission_tree">>(
      "permission_tree",
      computePermissionTree(hierarchy),
      options,
    );
  },
};
