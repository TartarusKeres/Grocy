// Owner WP: P1-05
// Legacy table `product_groups` (last CREATE in migrations/0037.sql); columns: TABLE_SCHEMA.product_groups in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("product_groups", {
  name: { type: String, required: true },
  description: String,
  row_created_timestamp: String,
  active: checkIn("active", [0, 1], { required: true }),
});
addUniqueIndexes(schema, "product_groups");

export const product_groups: LegacyModel<"product_groups"> = legacyModel("product_groups", schema);
