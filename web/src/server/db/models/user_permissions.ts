// Owner WP: P1-06
// Legacy table `user_permissions` (last CREATE in migrations/0110.sql); columns: TABLE_SCHEMA.user_permissions in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("user_permissions", {
  permission_id: { type: Number, required: true },
  user_id: { type: Number, required: true },
});
addUniqueIndexes(schema, "user_permissions");

export const user_permissions: LegacyModel<"user_permissions"> = legacyModel(
  "user_permissions",
  schema,
);
