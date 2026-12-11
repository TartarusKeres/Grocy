// Owner WP: P1-05
// Legacy table `product_groups` (last CREATE in migrations/0037.sql); columns: TABLE_SCHEMA.product_groups in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const product_groups: LegacyModel<"product_groups"> = stubModel("product_groups", "P1-05");
