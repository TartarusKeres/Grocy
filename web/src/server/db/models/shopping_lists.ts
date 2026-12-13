// Owner WP: P1-05
// Legacy table `shopping_lists` (last CREATE in migrations/0062.sql); columns: TABLE_SCHEMA.shopping_lists in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("shopping_lists", {
  name: { type: String, required: true },
  description: String,
  row_created_timestamp: String,
});
addUniqueIndexes(schema, "shopping_lists");

export const shopping_lists: LegacyModel<"shopping_lists"> = legacyModel("shopping_lists", schema);
