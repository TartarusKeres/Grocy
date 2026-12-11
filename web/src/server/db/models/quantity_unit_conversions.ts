// Owner WP: P1-05
// Legacy table `quantity_unit_conversions` (last CREATE in migrations/0082.sql); columns: TABLE_SCHEMA.quantity_unit_conversions in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const quantity_unit_conversions: LegacyModel<"quantity_unit_conversions"> = stubModel(
  "quantity_unit_conversions",
  "P1-05",
);
