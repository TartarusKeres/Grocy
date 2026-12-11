// Owner WP: P1-09
// Legacy view `permission_tree` (final definition in migrations/0110.sql).
// Stub created by P1-02: Not implemented (WP P1-09)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const permission_tree: ReadModel<ViewRow<"permission_tree">> = stubReadModel(
  "permission_tree",
  "P1-09",
);
