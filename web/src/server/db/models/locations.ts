// Owner WP: P1-05
// Legacy table `locations` (last CREATE in migrations/0002.sql); columns: TABLE_SCHEMA.locations in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("locations", {
  name: { type: String, required: true },
  description: String,
  row_created_timestamp: String,
  is_freezer: { type: Number, required: true },
  active: checkIn("active", [0, 1], { required: true }),
});
addUniqueIndexes(schema, "locations");

export const locations: LegacyModel<"locations"> = legacyModel("locations", schema);
