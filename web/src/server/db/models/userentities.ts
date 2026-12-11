// Owner WP: P1-06
// Legacy table `userentities` (last CREATE in migrations/0085.sql); columns: TABLE_SCHEMA.userentities in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const userentities: LegacyModel<"userentities"> = stubModel("userentities", "P1-06");
