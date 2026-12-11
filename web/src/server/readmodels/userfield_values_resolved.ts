// Owner WP: P2-02
// Legacy view `userfield_values_resolved` (final definition in migrations/0112.sql).
// Stub created by P1-02: Not implemented (WP P2-02)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW userfield_values_resolved
// AS
// SELECT
//   u.id, -- Dummy, LessQL needs an id column
//   u.entity,
//   u.name,
//   u.caption,
//   u.type,
//   u.show_as_column_in_tables,
//   u.row_created_timestamp,
//   u.config,
//   uv.object_id,
//   uv.value
// FROM userfields u
// JOIN userfield_values uv
//   ON u.id = uv.field_id
//
// UNION
//
// -- Kind of a hack, include userentity userfields also for the table userobjects
// SELECT
//   u.id, -- Dummy, LessQL needs an id column,
//   'userobjects',
//   u.name,
//   u.caption,
//   u.type,
//   u.show_as_column_in_tables,
//   u.row_created_timestamp,
//   u.config,
//   uv.object_id,
//   uv.value
// FROM userfields u
// JOIN userfield_values uv
//   ON u.id = uv.field_id
// WHERE u.entity like 'userentity-%'

export const userfield_values_resolved: ReadModel<ViewRow<"userfield_values_resolved">> =
  stubReadModel("userfield_values_resolved", "P2-02");
