// Owner WP: P1-06
// Legacy table `permission_hierarchy` (last CREATE in migrations/0110.sql); columns: TABLE_SCHEMA.permission_hierarchy in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

// Rows are seed data (P2-21); the model only defines the structure.
const schema = legacySchema("permission_hierarchy", {
  name: { type: String, required: true },
  // If the user has the parent permission, the user also has the child permission
  parent: Number,
});
addUniqueIndexes(schema, "permission_hierarchy");

export const permission_hierarchy: LegacyModel<"permission_hierarchy"> = legacyModel(
  "permission_hierarchy",
  schema,
);
