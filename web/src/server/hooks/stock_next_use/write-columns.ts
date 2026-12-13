// Owner WP: P2-05
import "server-only";

/** The stock columns the INSTEAD OF triggers copy from the view row. */
export const STOCK_NEXT_USE_WRITE_COLUMNS = [
  "product_id",
  "amount",
  "best_before_date",
  "purchased_date",
  "stock_id",
  "price",
  "open",
  "opened_date",
  "location_id",
  "shopping_location_id",
  "note",
] as const;

/** `NEW.<column>` for each written stock column (raw values). */
export function stockValues(row: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const c of STOCK_NEXT_USE_WRITE_COLUMNS) values[c] = row[c] ?? null;
  return values;
}
