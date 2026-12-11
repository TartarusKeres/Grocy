// Owner WP: P1-05
// Legacy table `locations` (last CREATE in migrations/0002.sql); columns: TABLE_SCHEMA.locations in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const locations: LegacyModel<"locations"> = stubModel("locations", "P1-05");
