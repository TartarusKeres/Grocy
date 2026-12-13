// Owner WP: P2-07
import "server-only";

// Test-only helpers: the legacy SQL that StockService runs, replayed on the SQLite oracle.
import type { SqliteOracle } from "../../../../../../tests/helpers";

import { phpFloat } from "./php";

export type SqlValues = Record<string, string | number | null>;

/** The tables a booking touches (with the stock_log caches). */
export const BOOKING_TABLES = [
  "stock",
  "stock_log",
  "products",
  "cache__products_average_price",
  "cache__products_last_purchased",
];

/** The fixture instant's date (tests run with the clock frozen there). */
export const FIXTURE_TODAY = "2026-01-15";

function literal(value: string | number | null): string {
  if (value === null) return "NULL";
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

/** `INSERT INTO <table>` with exactly these columns (LessQL `createRow(...)->save()`). */
export function sqlInsert(table: string, values: SqlValues): string {
  const columns = Object.keys(values);
  return `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map((c) => literal(values[c] ?? null)).join(", ")})`;
}

/** Port of the legacy CompactStockEntries statements, run on the oracle. */
export function legacyCompact(oracle: SqliteOracle, productId: number | null): void {
  const splits = productId
    ? oracle.all("SELECT * FROM stock_splits WHERE product_id = ?", [productId])
    : oracle.all("SELECT * FROM stock_splits");
  for (const s of splits) {
    const keep = String(s.stock_id_to_keep);
    for (const stockId of String(s.stock_id_group).split(",")) {
      if (stockId === keep) continue;
      oracle.exec(`UPDATE stock SET stock_id = '${keep}' WHERE stock_id = '${stockId}'`);
      oracle.exec(`UPDATE stock_log SET stock_id = '${keep}' WHERE stock_id = '${stockId}'`);
    }
    for (const id of String(s.id_group).split(",")) {
      if (id !== String(s.id_to_keep)) oracle.exec(`DELETE FROM stock WHERE id = ${id}`);
      else
        oracle.exec(
          `UPDATE stock SET amount = ${phpFloat(Number(s.total_amount))} WHERE id = ${id}`,
        );
    }
  }
}

/** One legacy purchase-style booking: the stock_log row, then the stock row. */
export function legacyBooking(
  oracle: SqliteOracle,
  values: SqlValues & { transaction_type: string; transaction_id: string; user_id: number },
): void {
  oracle.exec(sqlInsert("stock_log", values));
  const { transaction_type: _t, transaction_id: _id, user_id: _u, ...stock } = values;
  oracle.exec(sqlInsert("stock", stock));
}
