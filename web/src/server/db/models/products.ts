// Owner WP: P1-05
// Legacy table `products` (last CREATE in migrations/0207.sql); columns: TABLE_SCHEMA.products in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const products: LegacyModel<"products"> = stubModel("products", "P1-05");
