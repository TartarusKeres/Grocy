// Owner WP: P1-05
// Legacy table `quantity_units` (last CREATE in migrations/0003.sql); columns: TABLE_SCHEMA.quantity_units in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const quantity_units: LegacyModel<"quantity_units"> = stubModel("quantity_units", "P1-05");
