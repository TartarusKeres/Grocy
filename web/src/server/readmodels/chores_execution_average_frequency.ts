// Owner WP: P2-13
// Legacy view `chores_execution_average_frequency` (final definition in migrations/0167.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import { choresExecutionAverageFrequency, loadChoreData } from "@/server/services/chores/views";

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

type Row = ViewRow<"chores_execution_average_frequency">;

/** Port of the view `chores_execution_average_frequency` (computed in TypeScript, `@/server/services/chores/views`). */
export const chores_execution_average_frequency: ReadModel<Row> = {
  name: "chores_execution_average_frequency",
  columns: VIEW_SCHEMA.chores_execution_average_frequency.map((c) => c.name),
  async query(ctx, options) {
    const d = await loadChoreData(createRepository(ctx, { raw: true }));
    const rows = choresExecutionAverageFrequency(d);
    return applyReadModelOptions<Row>(
      "chores_execution_average_frequency",
      rows as unknown as Row[],
      options,
    );
  },
};
