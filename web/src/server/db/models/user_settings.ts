// Owner WP: P1-06
// Legacy table `user_settings` (last CREATE in migrations/0039.sql); columns: TABLE_SCHEMA.user_settings in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("user_settings", {
  user_id: { type: Number, required: true },
  key: { type: String, required: true },
  value: String,
  row_created_timestamp: String,
  row_updated_timestamp: String,
});
addUniqueIndexes(schema, "user_settings");

export const user_settings: LegacyModel<"user_settings"> = legacyModel("user_settings", schema);
