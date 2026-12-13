// Owner WP: P1-05
// Legacy table `quantity_units` (last CREATE in migrations/0003.sql); columns: TABLE_SCHEMA.quantity_units in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("quantity_units", {
  name: { type: String, required: true },
  description: String,
  row_created_timestamp: String,
  name_plural: String,
  plural_forms: String,
  active: checkIn("active", [0, 1], { required: true }),
});
addUniqueIndexes(schema, "quantity_units");

export const quantity_units: LegacyModel<"quantity_units"> = legacyModel("quantity_units", schema);
