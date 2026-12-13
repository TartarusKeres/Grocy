// Owner WP: P2-06
import "server-only";

// Shared helpers of the stock_log trigger-parity tests (test-only).
import type { InsertValues } from "@/server/contracts";

import { expectTriggerParity } from "../../../../tests/helpers";

export const TABLES = [
  "stock_log",
  "cache__products_average_price",
  "cache__products_last_purchased",
];

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
export const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

export type LogValues = Record<string, string | number | null>;

/** A purchase `stock_log` row with overrides. */
export function logRow(overrides: LogValues = {}): InsertValues<"stock_log"> {
  return {
    product_id: 10,
    amount: 2,
    best_before_date: "2026-02-01",
    purchased_date: "2026-01-15",
    stock_id: "p206-stock",
    transaction_type: "purchase",
    price: 1.25,
    location_id: 3,
    shopping_location_id: 1,
    user_id: 1,
    ...overrides,
  } as never;
}

function literal(value: string | number | null): string {
  if (value === null) return "NULL";
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

/** The legacy `INSERT INTO stock_log` for these values. */
export function sqlInsert(row: InsertValues<"stock_log">): string {
  const values = row as unknown as LogValues;
  const columns = Object.keys(values);
  return `INSERT INTO stock_log (${columns.join(", ")}) VALUES (${columns.map((c) => literal(values[c] ?? null)).join(", ")})`;
}
