// Owner WP: P2-09
import "server-only";

import { GrocyError, HttpError } from "@/server/contracts";
import type { StoredValue } from "@/server/services/quantity-units";

/** Request-body helpers for `/api/stock/shoppinglist/*` (port of the StockApiController checks). */

type Body = Readonly<Record<string, unknown>>;

/** Legacy messages (controllers/Api/StockApiController.php). */
export const NO_PRODUCT_ID = "No product id was supplied";
export const NO_VALID_LIST_ID = "No valid list_id was supplied";

/** PHP `empty()`. */
function phpEmpty(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === false ||
    value === 0 ||
    value === "" ||
    value === "0" ||
    (Array.isArray(value) && value.length === 0)
  );
}

/** PHP 8 `is_numeric()`. */
function phpIsNumeric(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "string") return false;
  return /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/.test(value);
}

/**
 * `array_key_exists($key) && !empty(...) && is_numeric(...)`: the value as a number, else
 * `undefined` (the caller's default applies).
 */
export function numericField(body: Body, key: string): number | undefined {
  const value = body[key];
  if (phpEmpty(value) || !phpIsNumeric(value)) return undefined;
  return Number(value);
}

/** `!empty(...)`: the value as given, else `undefined`. */
export function nonEmptyField(body: Body, key: string): StoredValue | undefined {
  const value = body[key];
  if (phpEmpty(value)) return undefined;
  if (typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  return String(value as never);
}

/** `filter_var($v, FILTER_VALIDATE_BOOLEAN) !== false` then `boolval($v)` (`done_only`). */
export function booleanField(body: Body, key: string): boolean {
  const value = body[key];
  if (value === true) return true;
  if (typeof value === "number") return value === 1;
  if (typeof value !== "string") return false;
  return ["1", "true", "on", "yes"].includes(value.trim().toLowerCase());
}

/**
 * Runs a service call like the legacy controller actions (`catch (\Exception) ->
 * GenericErrorResponse`): domain errors become 400 `{"error_message"}`; HTTP errors keep status.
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
