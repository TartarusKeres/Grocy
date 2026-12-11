// Owner WP: P1-05
// Legacy table `cache__products_last_purchased` (last CREATE in migrations/0226.sql); columns: TABLE_SCHEMA.cache__products_last_purchased in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const cache__products_last_purchased: LegacyModel<"cache__products_last_purchased"> =
  stubModel("cache__products_last_purchased", "P1-05");
