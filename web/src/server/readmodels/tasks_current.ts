// Owner WP: P2-15
// Legacy view `tasks_current` (final definition in migrations/0036.sql).
// Stub created by P1-02: Not implemented (WP P2-15)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW tasks_current
// AS
// SELECT *
// FROM tasks
// WHERE done = 0

export const tasks_current: ReadModel<ViewRow<"tasks_current">> = stubReadModel(
  "tasks_current",
  "P2-15",
);
