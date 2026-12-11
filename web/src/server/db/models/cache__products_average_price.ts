// Owner WP: P1-05
// Legacy table `cache__products_average_price` (last CREATE in migrations/0226.sql); columns: TABLE_SCHEMA.cache__products_average_price in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const cache__products_average_price: LegacyModel<"cache__products_average_price"> =
  stubModel("cache__products_average_price", "P1-05");
