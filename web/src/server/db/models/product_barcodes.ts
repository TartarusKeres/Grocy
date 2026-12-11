// Owner WP: P1-05
// Legacy table `product_barcodes` (last CREATE in migrations/0103.sql); columns: TABLE_SCHEMA.product_barcodes in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const product_barcodes: LegacyModel<"product_barcodes"> = stubModel(
  "product_barcodes",
  "P1-05",
);
