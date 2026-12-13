// Owner WP: P3-05
import "server-only";

/**
 * The write side of `StockApiController`: request-body handling of the booking actions
 * (`AddProduct`, `ConsumeProduct`, `TransferProduct`, `InventoryProduct`, `OpenProduct`), their
 * `…ByBarcode` variants and the path checks of `MergeProducts`/`CopyProduct`. The routes under
 * `/api/stock/products/**` are built from {@link bookingByIdRoute} and {@link bookingByBarcodeRoute}.
 */
import { apiResponse } from "@/server/api";
import { requirePermission } from "@/server/auth/permissions";
import {
  HttpError,
  PERMISSION,
  type ApiMethodDefinition,
  type PermissionName,
  type RequestContext,
  type TableRow,
} from "@/server/contracts";
import { resolveStockGrocycode } from "@/server/services/grocycode";
import { getProductIdFromBarcode } from "@/server/services/products";

import { asGenericError, getStockTransaction, isIsoDate, phpIsNumeric, requirePathId } from "./api";
import { addProduct } from "./bookings/add";
import type { BookingValue } from "./bookings/common";
import { consumeProduct } from "./bookings/consume";
import { inventoryProduct } from "./bookings/inventory";
import { openProduct } from "./bookings/open";
import { transferProduct } from "./bookings/transfer";

type Body = Record<string, unknown>;

/** The booking actions of the stock API. */
export type BookingOperation = "add" | "consume" | "transfer" | "inventory" | "open";

/** PHP `empty()` for the values a sanitised JSON body holds. */
export function phpEmpty(value: unknown): boolean {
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

/** PHP's coercion of a body value into a `bool` parameter (or an `if ($value)` test). */
export function phpBoolArg(value: unknown): boolean {
  return !phpEmpty(value);
}

/** PHP `filter_var($value, FILTER_VALIDATE_INT) !== false`. */
export function phpFilterInt(value: string | undefined): boolean {
  if (value === undefined) return false;
  const trimmed = value.trim();
  if (!/^[+-]?(0|[1-9]\d*)$/.test(trimmed)) return false;
  const n = BigInt(trimmed);
  return n >= -(2n ** 63n) && n < 2n ** 63n;
}

function phpType(value: unknown): string {
  if (Array.isArray(value)) return "array";
  if (value === null || value === undefined) return "null";
  if (typeof value === "object") return "array";
  return typeof value;
}

/**
 * A body value passed to a typed `float`/`int` service parameter. Numbers, numeric strings and
 * booleans coerce like PHP; anything else is the PHP TypeError, answered with 400 instead of 500
 * (decision `p3-05-stock-booking-api`).
 */
function numberArg(value: unknown, method: string, position: number, name: string): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "string" && phpIsNumeric(value)) return Number(value);
  throw new HttpError(
    400,
    `StockService::${method}(): Argument #${position} ($${name}) must be of type float, ${phpType(value)} given`,
  );
}

/** A loosely typed body value passed through to the service (`$price`, `$note`, …). */
function bookingValue(value: unknown): BookingValue {
  if (typeof value === "boolean") return value ? 1 : "";
  if (typeof value === "number" || typeof value === "string") return value;
  return null;
}

const has = (body: Body, key: string) => Object.hasOwn(body, key);
const numericOrNull = (body: Body, key: string): BookingValue =>
  has(body, key) && phpIsNumeric(body[key]) ? bookingValue(body[key]) : null;
const isoDateOrNull = (body: Body, key: string): string | null =>
  has(body, key) && isIsoDate(body[key]) ? body[key] : null;
const specificStockEntryId = (body: Body): string =>
  has(body, "stock_entry_id") && !phpEmpty(body.stock_entry_id)
    ? String(body.stock_entry_id)
    : "default";

function requireKey(body: Body, key: string, message: string): void {
  if (!has(body, key)) throw new HttpError(400, message);
}

/** Port of `StockApiController::AddProduct` (StockApiController.php:85-160). */
async function addFromBody(ctx: RequestContext, productId: number, body: Body): Promise<string> {
  requireKey(body, "amount", "An amount is required");
  return addProduct(ctx, productId, {
    amount: numberArg(body.amount, "AddProduct", 2, "amount"),
    bestBeforeDate: isoDateOrNull(body, "best_before_date"),
    purchasedDate: isoDateOrNull(body, "purchased_date") ?? ctx.clock.today(),
    price: numericOrNull(body, "price"),
    locationId: numericOrNull(body, "location_id"),
    shoppingLocationId: numericOrNull(body, "shopping_location_id"),
    transactionType:
      has(body, "transaction_type") && !phpEmpty(body.transaction_type)
        ? String(body.transaction_type)
        : "purchase",
    stockLabelType: (numericOrNull(body, "stock_label_type") ?? 0) as number | string,
    note: has(body, "note") ? bookingValue(body.note) : null,
  });
}

/** Port of `StockApiController::ConsumeProduct` (StockApiController.php:284-353). */
async function consumeFromBody(
  ctx: RequestContext,
  productId: number,
  body: Body,
): Promise<string> {
  requireKey(body, "amount", "An amount is required");
  return consumeProduct(ctx, productId, {
    amount: numberArg(body.amount, "ConsumeProduct", 2, "amount"),
    spoiled: has(body, "spoiled") ? phpBoolArg(body.spoiled) : false,
    // Legacy quirk kept: the check reads `transaction_type`, the value `transactiontype`
    transactionType:
      has(body, "transaction_type") && !phpEmpty(body.transactiontype)
        ? String(body.transactiontype)
        : "consume",
    specificStockEntryId: specificStockEntryId(body),
    locationId:
      has(body, "location_id") && !phpEmpty(body.location_id)
        ? numericOrNull(body, "location_id")
        : null,
    recipeId: numericOrNull(body, "recipe_id"),
    consumeExactAmount: has(body, "exact_amount") ? phpBoolArg(body.exact_amount) : false,
    allowSubproductSubstitution: has(body, "allow_subproduct_substitution")
      ? phpBoolArg(body.allow_subproduct_substitution)
      : false,
  });
}

/** Port of `StockApiController::TransferProduct` (StockApiController.php:843-886). */
async function transferFromBody(
  ctx: RequestContext,
  productId: number,
  body: Body,
): Promise<string> {
  requireKey(body, "amount", "An amount is required");
  requireKey(body, "location_id_from", "A transfer from location is required");
  requireKey(body, "location_id_to", "A transfer to location is required");
  return transferProduct(ctx, productId, {
    amount: numberArg(body.amount, "TransferProduct", 2, "amount"),
    locationIdFrom: numberArg(body.location_id_from, "TransferProduct", 3, "locationIdFrom"),
    locationIdTo: numberArg(body.location_id_to, "TransferProduct", 4, "locationIdTo"),
    specificStockEntryId: specificStockEntryId(body),
  });
}

/** Port of `StockApiController::InventoryProduct` (StockApiController.php:484-552). */
async function inventoryFromBody(
  ctx: RequestContext,
  productId: number,
  body: Body,
): Promise<string> {
  requireKey(body, "new_amount", "An new amount is required");
  return inventoryProduct(ctx, productId, {
    newAmount: numberArg(body.new_amount, "InventoryProduct", 2, "newAmount"),
    bestBeforeDate: isoDateOrNull(body, "best_before_date"),
    purchasedDate: isoDateOrNull(body, "purchased_date"),
    locationId: numericOrNull(body, "location_id"),
    price: numericOrNull(body, "price"),
    shoppingLocationId: numericOrNull(body, "shopping_location_id"),
    stockLabelType: (numericOrNull(body, "stock_label_type") ?? 0) as number | string,
    note: has(body, "note") ? bookingValue(body.note) : null,
  });
}

/** Port of `StockApiController::OpenProduct` (StockApiController.php:567-612). */
async function openFromBody(ctx: RequestContext, productId: number, body: Body): Promise<string> {
  requireKey(body, "amount", "An amount is required");
  return openProduct(ctx, productId, {
    amount: numberArg(body.amount, "OpenProduct", 2, "amount"),
    locationId:
      has(body, "location_id") && !phpEmpty(body.location_id)
        ? numericOrNull(body, "location_id")
        : null,
    specificStockEntryId: specificStockEntryId(body),
    allowSubproductSubstitution: has(body, "allow_subproduct_substitution")
      ? phpBoolArg(body.allow_subproduct_substitution)
      : false,
  });
}

const OPERATIONS: Record<
  BookingOperation,
  {
    permission: PermissionName;
    /** The `…ByBarcode` action copies a grocycode's stock entry into `stock_entry_id`. */
    targetsStockEntry: boolean;
    run: (ctx: RequestContext, productId: number, body: Body) => Promise<string>;
  }
> = {
  add: { permission: PERMISSION.STOCK_PURCHASE, targetsStockEntry: false, run: addFromBody },
  consume: { permission: PERMISSION.STOCK_CONSUME, targetsStockEntry: true, run: consumeFromBody },
  transfer: {
    permission: PERMISSION.STOCK_TRANSFER,
    targetsStockEntry: true,
    run: transferFromBody,
  },
  inventory: {
    permission: PERMISSION.STOCK_INVENTORY,
    targetsStockEntry: false,
    run: inventoryFromBody,
  },
  open: { permission: PERMISSION.STOCK_OPEN, targetsStockEntry: true, run: openFromBody },
};

/**
 * Runs a booking action and answers like `StockApiController::StockTransactions`: the `stock_log`
 * rows of the new transaction. Domain errors become `400 {"error_message"}`.
 */
export async function bookFromRequest(
  ctx: RequestContext,
  operation: BookingOperation,
  productId: number,
  body: Body,
): Promise<TableRow<"stock_log">[]> {
  return asGenericError(async () => {
    const transactionId = await OPERATIONS[operation].run(ctx, productId, body);
    return getStockTransaction(ctx, transactionId);
  });
}

/** `POST /api/stock/products/{productId}/<operation>` (static permission, like legacy). */
export function bookingByIdRoute(operation: BookingOperation): ApiMethodDefinition {
  return {
    permission: OPERATIONS[operation].permission,
    handler: async ({ ctx, params, body }) => {
      const data = await body();
      // Legacy passes the path text to `int $productId` (TypeError); decision p3-04-stock-read-api
      const productId = requirePathId(params.productId, "Product does not exist or is inactive");
      return apiResponse(await bookFromRequest(ctx, operation, productId, data));
    },
  };
}

/**
 * `POST /api/stock/products/by-barcode/{barcode}/<operation>`: resolves the product (grocycode or
 * `product_barcodes`), then checks the operation's permission (legacy checks it inside the
 * delegated action; 403 instead of legacy's 400, decision `p3-05-stock-booking-api`).
 */
export function bookingByBarcodeRoute(operation: BookingOperation): ApiMethodDefinition {
  const { permission, targetsStockEntry } = OPERATIONS[operation];
  return {
    handler: async ({ ctx, params, body }) => {
      const barcode = params.barcode ?? "";
      const productId = await asGenericError(() => getProductIdFromBarcode(ctx, barcode));
      requirePermission(permission, ctx);
      const data = { ...(await body()) };
      if (targetsStockEntry) {
        const target = await asGenericError(() => Promise.resolve(resolveStockGrocycode(barcode)));
        if (target !== null && target.stock_entry_id !== null) {
          data.stock_entry_id = target.stock_entry_id;
        }
      }
      return apiResponse(await bookFromRequest(ctx, operation, productId, data));
    },
  };
}

/**
 * The path ids of `MergeProducts`/`CopyProduct`: `FILTER_VALIDATE_INT`, else the legacy message
 * (400).
 */
export function validIntPathIds(values: (string | undefined)[], message: string): number[] {
  if (!values.every(phpFilterInt)) throw new HttpError(400, message);
  return values.map((v) => Number((v ?? "").trim()));
}
