// Owner WP: P1-06
// Legacy table `users` (last CREATE in migrations/0026.sql); columns: TABLE_SCHEMA.users in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("users", {
  username: { type: String, required: true },
  first_name: String,
  last_name: String,
  password: { type: String, required: true },
  row_created_timestamp: String,
  picture_file_name: String,
});
addUniqueIndexes(schema, "users");

export const users: LegacyModel<"users"> = legacyModel("users", schema);
