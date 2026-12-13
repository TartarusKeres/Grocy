// Owner WP: P1-06
// Legacy table `chores_log` (last CREATE in migrations/0035.sql); columns: TABLE_SCHEMA.chores_log in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("chores_log", {
  chore_id: { type: Number, required: true },
  tracked_time: String,
  done_by_user_id: Number,
  row_created_timestamp: String,
  undone: checkIn("undone", [0, 1], { required: true }),
  undone_timestamp: String,
  skipped: checkIn("skipped", [0, 1], { required: true }),
  scheduled_execution_time: String,
});
addUniqueIndexes(schema, "chores_log");
// CREATE INDEX ix_chores_log_performance1 ON chores_log (chore_id, undone, tracked_time)
schema.index({ chore_id: 1, undone: 1, tracked_time: 1 }, { name: "ix_chores_log_performance1" });

export const chores_log: LegacyModel<"chores_log"> = legacyModel("chores_log", schema);
