// Owner WP: P2-13
// Legacy view `chores_execution_average_frequency` (final definition in migrations/0167.sql).
// Stub created by P1-02: Not implemented (WP P2-13)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW chores_execution_average_frequency
// AS
//
// SELECT
//   cet.chore_id,
//   AVG(cet.frequency_hours) AS average_frequency_hours
// FROM chores_execution_timeline cet
// GROUP BY cet.chore_id

export const chores_execution_average_frequency: ReadModel<
  ViewRow<"chores_execution_average_frequency">
> = stubReadModel("chores_execution_average_frequency", "P2-13");
