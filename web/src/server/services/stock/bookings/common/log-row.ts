// Owner WP: P2-07
import "server-only";

import type { InsertValues } from "@/server/contracts";

import type { TransactionType } from "./constants";

/** A value as the booking services pass it to a column (numbers may arrive as numeric strings). */
export type BookingValue = string | number | null;

/** The columns of a `stock_log` row that bookings set. */
export interface StockLogFields {
  product_id: number;
  amount: number;
  stock_id: string;
  transaction_type: TransactionType;
  user_id: number;
  best_before_date?: BookingValue;
  purchased_date?: BookingValue;
  used_date?: BookingValue;
  spoiled?: number;
  price?: BookingValue;
  opened_date?: BookingValue;
  location_id?: BookingValue;
  recipe_id?: BookingValue;
  correlation_id?: string | null;
  transaction_id?: string | null;
  stock_row_id?: number | null;
  shopping_location_id?: BookingValue;
  note?: BookingValue;
}

/**
 * The insert values of a `stock_log` row. Like LessQL `createRow([...])`, only the given keys are
 * written (an explicit `null` is stored as NULL, a missing key gets the column default).
 */
export function stockLogRow(fields: StockLogFields): InsertValues<"stock_log"> {
  const row: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) row[k] = v;
  return row as unknown as InsertValues<"stock_log">;
}

/** The columns of a `stock` row that bookings set. */
export interface StockFields {
  product_id: number;
  amount: number;
  stock_id: string;
  best_before_date?: BookingValue;
  purchased_date?: BookingValue;
  price?: BookingValue;
  open?: number;
  opened_date?: BookingValue;
  location_id?: BookingValue;
  shopping_location_id?: BookingValue;
  note?: BookingValue;
}

/** The insert values of a `stock` row (only the given keys, like {@link stockLogRow}). */
export function stockRow(fields: StockFields): InsertValues<"stock"> {
  const row: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) row[k] = v;
  return row as unknown as InsertValues<"stock">;
}
