// Owner WP: P3-06
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/barcodes/external-lookup/{barcode} -> StockApiController::ExternalBarcodeLookup (permissions: MASTER_DATA_EDIT)
// Stub created by P1-02: Not implemented (WP P3-06)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-06", ["GET"]);
