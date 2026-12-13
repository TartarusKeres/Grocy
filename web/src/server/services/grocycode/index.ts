// Owner WP: P2-19a
/**
 * Grocycode resolution for the stock API (by-barcode routes) and `getProductIdFromBarcode` (P2-04).
 * Pure: no database access. Legacy sources: `StockService::GetProductIdFromBarcode` (grocycode
 * branch) and `StockApiController::{Consume,Open,Transfer}ProductByBarcode` (stock entry targeting).
 */
import "server-only";

import { NotFoundError, ValidationError } from "@/server/contracts";
import { GROCYCODE_TYPE, parseGrocycode } from "@/lib/grocycode";

export interface StockGrocycodeTarget {
  readonly product_id: number;
  /** The stock entry's `stock_id` (first extra field), or null for a plain product code. */
  readonly stock_entry_id: string | null;
}

/**
 * Resolves a product grocycode for the stock API, or returns null when `barcode` is not a grocycode
 * (the caller then looks up `product_barcodes`).
 *
 * Throws `ValidationError('Invalid Grocycode')` for a grocycode of another type, a battery code
 * included (legacy `Grocycode::Validate` accepted `b`; StockService.php:860). Throws
 * `NotFoundError('Product does not exist')` when the id is not a whole number (legacy passed the
 * text on and the stock service failed on it; decision `p2-19a-grocycode-forms`).
 */
export function resolveStockGrocycode(barcode: string): StockGrocycodeTarget | null {
  const parsed = parseGrocycode(barcode);
  if (!parsed.ok) {
    if (parsed.error === "unsupported-type") {
      // services/StockService.php:860
      throw new ValidationError("Invalid Grocycode");
    }
    return null;
  }
  const gc = parsed.grocycode;
  if (gc.type !== GROCYCODE_TYPE.PRODUCT) {
    // services/StockService.php:860
    throw new ValidationError("Invalid Grocycode");
  }
  if (!/^\d+$/.test(gc.id)) {
    throw new NotFoundError("Product does not exist");
  }
  // StockApiController.php:364 `if ($gc->GetExtraData())`: any extra field, even '', targets an entry
  const first = gc.extra[0];
  return { product_id: Number(gc.id), stock_entry_id: first === undefined ? null : first };
}

/** Port of the grocycode branch of `StockService::GetProductIdFromBarcode`: null if not a grocycode. */
export function productIdFromGrocycode(barcode: string): number | null {
  return resolveStockGrocycode(barcode)?.product_id ?? null;
}
