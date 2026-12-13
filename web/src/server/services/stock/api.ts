// Owner WP: P3-04
import "server-only";

/**
 * Request helpers shared by the stock API routes (`/api/stock/**`): path id parsing, the legacy
 * `FilteredApiResponse` query handling and the `GenericErrorResponse` mapping of the
 * `StockApiController` actions.
 */
import { isNumeric } from "@/server/config/parse";
import {
  GrocyError,
  HttpError,
  NotFoundError,
  type RequestContext,
  type TableName,
  type TableRow,
  type ViewName,
} from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { parseObjectsQuery } from "@/server/objects";
import {
  applyInMemory,
  fromLegacyAst,
  schemaInfoForTable,
  schemaInfoForView,
} from "@/server/query";

/**
 * Legacy controllers catch every exception of the action and answer
 * `400 {"error_message": <message>}` (`GenericErrorResponse`). HTTP errors keep their status.
 */
export async function asGenericError<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof GrocyError && !(error instanceof HttpError)) {
      throw new HttpError(400, error.message, { cause: error });
    }
    throw error;
  }
}

/**
 * A path id as an integer, or `null` when it is not one. Legacy passes the raw string to services
 * typed `int` (a 500 TypeError for `abc`) or compares it in SQL (no match); decision
 * `p3-04-stock-read-api`.
 */
export function pathId(value: string | undefined): number | null {
  if (value === undefined || !/^-?\d+$/.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : null;
}

/** {@link pathId}, or `HttpError(400, message)` (the service's own not-found wording). */
export function requirePathId(value: string | undefined, message: string): number {
  const id = pathId(value);
  if (id === null) throw new HttpError(400, message);
  return id;
}

/** PHP `filter_var($value, FILTER_VALIDATE_BOOLEAN)` is `true`. */
export function phpFilterTrue(value: string | null): boolean {
  return value !== null && ["1", "true", "on", "yes"].includes(value.trim().toLowerCase());
}

/** PHP `is_numeric`. */
export function phpIsNumeric(value: unknown): boolean {
  return isNumeric(value);
}

/** Port of `IsIsoDate` (helpers/extensions.php): a real calendar date written as `Y-m-d`. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/**
 * Port of `BaseApiController::FilteredApiResponse`/`QueryData` over a service result:
 * `query[]=`, `order`, `limit`, `offset`, with the SQLite affinity of the source table or view.
 */
export function filterRows<R extends object>(
  rows: readonly R[],
  searchParams: URLSearchParams,
  source: { table: TableName } | { view: ViewName },
): R[] {
  const schema =
    "table" in source ? schemaInfoForTable(source.table) : schemaInfoForView(source.view);
  return applyInMemory(rows, fromLegacyAst(parseObjectsQuery(searchParams)), schema);
}

/** Port of `StockApiController::StockBooking`: one `stock_log` row by id. */
export async function getStockBooking(
  ctx: RequestContext,
  bookingId: string | undefined,
): Promise<TableRow<"stock_log">> {
  const id = pathId(bookingId);
  const row = id === null ? null : await createRepository(ctx).findById("stock_log", id);
  if (!row) throw new NotFoundError("Stock booking does not exist");
  return row;
}

/** Port of `StockApiController::StockTransactions`: the `stock_log` rows of a transaction. */
export async function getStockTransaction(
  ctx: RequestContext,
  transactionId: string,
): Promise<TableRow<"stock_log">[]> {
  const rows = await createRepository(ctx).find("stock_log", { transaction_id: transactionId });
  if (rows.length === 0) {
    throw new NotFoundError("No transaction was found by the given transaction id");
  }
  return rows.sort((a, b) => a.id - b.id);
}
