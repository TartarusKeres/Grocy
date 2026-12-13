// Owner WP: P1-05
// Legacy table `shopping_locations` (last CREATE in migrations/0099.sql); columns: TABLE_SCHEMA.shopping_locations in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("shopping_locations", {
  name: { type: String, required: true },
  description: String,
  row_created_timestamp: String,
  active: checkIn("active", [0, 1], { required: true }),
});
addUniqueIndexes(schema, "shopping_locations");

export const shopping_locations: LegacyModel<"shopping_locations"> = legacyModel(
  "shopping_locations",
  schema,
);
