// Owner WP: P2-08
import "server-only";

// Test-only helpers: the statements StockService's consume/open/transfer loops run per stock entry,
// replayed on the SQLite oracle (the amounts and entry order are given by each test).
import type { SqliteOracle } from "../../../../../../tests/helpers";
import { sqlInsert, type SqlValues } from "../common/testing";

export const TODAY = "2026-01-15";

/** The `stock_next_use` row `id` as legacy reads it. */
export function nextUseRow(oracle: SqliteOracle, id: number): SqlValues {
  const [row] = oracle.all("SELECT * FROM stock_next_use WHERE id = ?", [id]) as SqlValues[];
  if (!row) throw new Error(`no stock entry ${id}`);
  return row;
}

const set = (values: SqlValues): string =>
  Object.entries(values)
    .map(([k, v]) => `${k} = ${v === null ? "NULL" : `'${String(v).replaceAll("'", "''")}'`}`)
    .join(", ");

/** One ConsumeProduct round on entry `id`: the log row, then delete (whole) or update (split). */
export function legacyConsumeEntry(
  oracle: SqliteOracle,
  id: number,
  take: number,
  log: {
    transaction_id: string;
    transaction_type?: string;
    spoiled?: number;
    recipe_id?: number | null;
  },
): void {
  const e = nextUseRow(oracle, id);
  oracle.exec(
    sqlInsert("stock_log", {
      product_id: e.product_id!,
      amount: take * -1,
      best_before_date: e.best_before_date ?? null,
      purchased_date: e.purchased_date ?? null,
      used_date: TODAY,
      spoiled: log.spoiled ?? 0,
      stock_id: e.stock_id!,
      transaction_type: log.transaction_type ?? "consume",
      price: e.price ?? null,
      opened_date: e.opened_date ?? null,
      recipe_id: log.recipe_id ?? null,
      transaction_id: log.transaction_id,
      user_id: 1,
      location_id: e.location_id ?? null,
      note: e.note ?? null,
      shopping_location_id: e.shopping_location_id ?? null,
    }),
  );
  if (take >= Number(e.amount)) oracle.exec(`DELETE FROM stock_next_use WHERE id = ${id}`);
  else
    oracle.exec(
      `UPDATE stock_next_use SET ${set({ amount: Number(e.amount) - take })} WHERE id = ${id}`,
    );
}

/** One OpenProduct round on entry `id` (split: `restStockId` for the new unopened entry). */
export function legacyOpenEntry(
  oracle: SqliteOracle,
  id: number,
  open: number,
  opts: { transaction_id: string; best_before_date: string | null; restStockId?: string },
): void {
  const e = nextUseRow(oracle, id);
  const whole = open >= Number(e.amount);
  if (!whole) {
    oracle.exec(
      sqlInsert("stock", {
        product_id: e.product_id!,
        amount: Number(e.amount) - open,
        best_before_date: e.best_before_date ?? null,
        purchased_date: e.purchased_date ?? null,
        location_id: e.location_id ?? null,
        shopping_location_id: e.shopping_location_id ?? null,
        stock_id: opts.restStockId!,
        price: e.price ?? null,
        note: e.note ?? null,
      }),
    );
  }
  oracle.exec(
    sqlInsert("stock_log", {
      product_id: e.product_id!,
      amount: whole ? Number(e.amount) : open,
      best_before_date: e.best_before_date ?? null,
      purchased_date: e.purchased_date ?? null,
      stock_id: e.stock_id!,
      location_id: e.location_id ?? null,
      shopping_location_id: e.shopping_location_id ?? null,
      transaction_type: "product-opened",
      price: e.price ?? null,
      opened_date: TODAY,
      transaction_id: opts.transaction_id,
      user_id: 1,
      note: e.note ?? null,
    }),
  );
  const changes: SqlValues = whole
    ? { open: 1, opened_date: TODAY, best_before_date: opts.best_before_date }
    : { amount: open, open: 1, opened_date: TODAY, best_before_date: opts.best_before_date };
  oracle.exec(`UPDATE stock_next_use SET ${set(changes)} WHERE id = ${id}`);
}

/** One TransferProduct round on entry `id`. */
export function legacyTransferEntry(
  oracle: SqliteOracle,
  id: number,
  move: number,
  opts: {
    transaction_id: string;
    correlation_id: string;
    to: number;
    best_before_date: string | null;
  },
): void {
  const e = nextUseRow(oracle, id);
  const whole = move >= Number(e.amount);
  const moved = whole ? Number(e.amount) : move;
  const log = (type: string, amount: number, bbd: unknown, location: unknown) =>
    oracle.exec(
      sqlInsert("stock_log", {
        product_id: e.product_id!,
        amount,
        best_before_date: (bbd ?? null) as string | null,
        purchased_date: e.purchased_date ?? null,
        stock_id: e.stock_id!,
        transaction_type: type,
        price: e.price ?? null,
        opened_date: e.opened_date ?? null,
        location_id: (location ?? null) as number | null,
        shopping_location_id: e.shopping_location_id ?? null,
        correlation_id: opts.correlation_id,
        transaction_id: opts.transaction_id,
        user_id: 1,
        note: e.note ?? null,
      }),
    );
  log("transfer_from", moved * -1, e.best_before_date, e.location_id);
  log("transfer_to", moved, opts.best_before_date, opts.to);
  if (whole) {
    oracle.exec(
      `UPDATE stock_next_use SET ${set({ location_id: opts.to, best_before_date: opts.best_before_date })} WHERE id = ${id}`,
    );
  } else {
    oracle.exec(
      `UPDATE stock_next_use SET ${set({ amount: Number(e.amount) - move })} WHERE id = ${id}`,
    );
    oracle.exec(
      sqlInsert("stock", {
        product_id: e.product_id!,
        amount: move,
        best_before_date: opts.best_before_date,
        purchased_date: e.purchased_date ?? null,
        stock_id: e.stock_id!,
        price: e.price ?? null,
        location_id: opts.to,
        shopping_location_id: e.shopping_location_id ?? null,
        open: e.open!,
        opened_date: e.opened_date ?? null,
        note: e.note ?? null,
      }),
    );
  }
}
