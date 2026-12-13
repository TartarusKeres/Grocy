// Owner WP: P1-06
// Legacy table `chores` (last CREATE in migrations/0035.sql(rename)); columns: TABLE_SCHEMA.chores in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("chores", {
  name: { type: String, required: true },
  description: String,
  period_type: { type: String, required: true },
  period_days: Number,
  row_created_timestamp: String,
  period_config: String,
  track_date_only: Number,
  rollover: Number,
  assignment_type: String,
  assignment_config: String,
  next_execution_assigned_to_user_id: Number,
  consume_product_on_execution: { type: Number, required: true },
  product_id: Number,
  product_amount: Number,
  period_interval: {
    type: Number,
    required: true,
    // CHECK(period_interval > 0); NULL passes a SQLite CHECK
    validate: {
      validator: (v: unknown) => v === null || v === undefined || Number(v) > 0,
      message: "CHECK constraint failed: period_interval > 0",
    },
  },
  active: checkIn("active", [0, 1], { required: true }),
  start_date: String,
  rescheduled_date: String,
  rescheduled_next_execution_assigned_to_user_id: Number,
});
addUniqueIndexes(schema, "chores");
// CREATE INDEX ix_chores_performance1 ON chores (id, active)
schema.index({ _id: 1, active: 1 }, { name: "ix_chores_performance1" });

export const chores: LegacyModel<"chores"> = legacyModel("chores", schema);
