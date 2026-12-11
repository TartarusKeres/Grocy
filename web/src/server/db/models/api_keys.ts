// Owner WP: P1-06
// Legacy table `api_keys` (last CREATE in migrations/0028.sql); columns: TABLE_SCHEMA.api_keys in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const api_keys: LegacyModel<"api_keys"> = stubModel("api_keys", "P1-06");
