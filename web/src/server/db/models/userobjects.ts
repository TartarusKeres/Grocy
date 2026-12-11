// Owner WP: P1-06
// Legacy table `userobjects` (last CREATE in migrations/0085.sql); columns: TABLE_SCHEMA.userobjects in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const userobjects: LegacyModel<"userobjects"> = stubModel("userobjects", "P1-06");
