// Owner WP: P1-06
// Legacy table `sessions` (last CREATE in migrations/0256.sql); columns: TABLE_SCHEMA.sessions in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

// token_hash is UNIQUE (`ux_sessions_token_hash`); token semantics: P1-09.
const schema = legacySchema("sessions", {
  user_id: { type: Number, required: true },
  token_type: { type: Number, required: true },
  token_hash: { type: String, required: true },
  expires: { type: String, required: true },
  last_used: String,
  client_info: String,
  row_created_timestamp: String,
});
addUniqueIndexes(schema, "sessions");
// CREATE INDEX ix_sessions_performance1 ON sessions (token_type, token_hash)
schema.index({ token_type: 1, token_hash: 1 }, { name: "ix_sessions_performance1" });

export const sessions: LegacyModel<"sessions"> = legacyModel("sessions", schema);
