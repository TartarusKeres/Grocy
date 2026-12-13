// Owner WP: P2-08
import "server-only";

import { NotFoundError, ValidationError, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import { getProductDetails } from "@/server/services/stock/queries";

import {
  NEVER_DUE_DATE,
  TRANSACTION_TYPE,
  addDays,
  bookingIds,
  bookingUserId,
  locationExists,
  productExists,
  stockLogRow,
  stockRow,
  type BookingOptions,
  type BookingValue,
} from "../common";
import { DEFAULT_STOCK_ENTRY, amountValue, stockAmountSum, stockEntries } from "../consume/shared";

/** The parameters of StockService::TransferProduct after `$productId`. */
export interface TransferProductInput {
  amount: number;
  locationIdFrom: number;
  locationIdTo: number;
  /** A `stock_id`, or `"default"` (every entry at the source location, in default consume order). */
  specificStockEntryId?: string;
  transactionId?: string | null;
}

type Details = {
  product: {
    enable_tare_weight_handling: unknown;
    default_best_before_days_after_freezing: unknown;
    default_best_before_days_after_thawing: unknown;
  };
};

const num = (v: unknown): number => (v === null || v === undefined || v === "" ? 0 : Number(v));

/**
 * Port of StockService::TransferProduct (services/StockService.php:1303-1514) without label
 * reprinting (ADR-011): moves `amount` from one location to another, entry by entry, logging a
 * `transfer_from`/`transfer_to` pair per entry (one correlation id per pair). With
 * STOCK_PRODUCT_FREEZING, moving into a freezer sets the "after freezing" due date and moving out
 * of one the "after thawing" due date. Returns the transaction id.
 */
export async function transferProduct(
  ctx: RequestContext,
  productId: number,
  input: TransferProductInput,
  options: BookingOptions = {},
): Promise<string> {
  return withTransaction(async () => {
    const repository = createRepository(ctx);
    const newId = bookingIds(ctx, options);
    let amount = Number(input.amount);
    const locationIdFrom = Number(input.locationIdFrom);
    const locationIdTo = Number(input.locationIdTo);

    if (!(await productExists(repository, productId))) {
      // services/StockService.php:1307
      throw new NotFoundError("Product does not exist or is inactive");
    }
    if (!(await locationExists(repository, locationIdFrom))) {
      // services/StockService.php:1312
      throw new NotFoundError("Source location does not exist");
    }
    if (!(await locationExists(repository, locationIdTo))) {
      // services/StockService.php:1317
      throw new NotFoundError("Destination location does not exist");
    }

    const product = ((await getProductDetails(ctx, productId)) as unknown as Details).product;
    if (num(product.enable_tare_weight_handling) === 1) {
      // services/StockService.php:1328
      throw new ValidationError("Transferring tare weight enabled products is not yet possible");
    }

    const atFrom = await stockAmountSum(ctx, {
      product_id: productId,
      location_id: locationIdFrom,
    });
    const entries = await stockEntries(ctx, productId, {
      locationId: locationIdFrom,
      excludeOpened: false,
      allowSubproductSubstitution: false,
      specificStockEntryId: input.specificStockEntryId ?? DEFAULT_STOCK_ENTRY,
    });
    if (amount > atFrom) {
      // services/StockService.php:1336
      throw new ValidationError(
        "Amount to be transferred cannot be > current stock amount at the source location",
      );
    }

    const transactionId = input.transactionId ?? newId();
    const userId = bookingUserId(ctx);
    const freezing = ctx.config.isFeatureEnabled("STOCK_PRODUCT_FREEZING");
    const from = freezing ? await repository.findById("locations", locationIdFrom) : null;
    const to = freezing ? await repository.findById("locations", locationIdTo) : null;
    const today = ctx.clock.today();

    for (const entry of entries) {
      if (amount === 0) break;

      let newBestBeforeDate: BookingValue = entry.best_before_date;
      if (freezing && from && to) {
        const afterFreezing = num(product.default_best_before_days_after_freezing);
        const afterThawing = num(product.default_best_before_days_after_thawing);
        // Moved from a non-freezer to a freezer location -> freeze
        if (
          num(from.is_freezer) === 0 &&
          num(to.is_freezer) === 1 &&
          (afterFreezing > 0 || afterFreezing === -1)
        ) {
          newBestBeforeDate = afterFreezing === -1 ? NEVER_DUE_DATE : addDays(today, afterFreezing);
        }
        // Moved from a freezer to a non-freezer location -> thaw
        if (num(from.is_freezer) === 1 && num(to.is_freezer) === 0 && afterThawing > 0) {
          newBestBeforeDate = addDays(today, afterThawing);
        }
      }

      const correlationId = newId();
      const entryAmount = Number(entry.amount);
      const moved = amount >= entryAmount ? entryAmount : amount;
      const log = (
        type: typeof TRANSACTION_TYPE.TRANSFER_FROM | typeof TRANSACTION_TYPE.TRANSFER_TO,
      ) =>
        repository.insert(
          "stock_log",
          stockLogRow({
            product_id: entry.product_id,
            amount: amountValue(type === TRANSACTION_TYPE.TRANSFER_FROM ? moved * -1 : moved),
            best_before_date:
              type === TRANSACTION_TYPE.TRANSFER_FROM ? entry.best_before_date : newBestBeforeDate,
            purchased_date: entry.purchased_date,
            stock_id: entry.stock_id,
            transaction_type: type,
            price: entry.price,
            opened_date: entry.opened_date,
            location_id: type === TRANSACTION_TYPE.TRANSFER_FROM ? entry.location_id : locationIdTo,
            shopping_location_id: entry.shopping_location_id,
            correlation_id: correlationId,
            transaction_id: transactionId,
            user_id: userId,
            note: entry.note,
          }),
        );
      await log(TRANSACTION_TYPE.TRANSFER_FROM);
      await log(TRANSACTION_TYPE.TRANSFER_TO);

      if (amount >= entryAmount) {
        // Take the whole stock entry
        await repository.update("stock_next_use", { id: entry.id }, {
          location_id: locationIdTo,
          best_before_date: newBestBeforeDate,
        } as never);
        amount -= entryAmount;
      } else {
        // The existing entry keeps the rest at the source location...
        await repository.update(
          "stock_next_use",
          { id: entry.id },
          { amount: amountValue(entryAmount - amount) },
        );
        // ...and the transferred amount gets into a new entry (same stock_id)
        await repository.insert(
          "stock",
          stockRow({
            product_id: entry.product_id,
            amount: amountValue(amount),
            best_before_date: newBestBeforeDate,
            purchased_date: entry.purchased_date,
            stock_id: entry.stock_id,
            price: entry.price,
            location_id: locationIdTo,
            shopping_location_id: entry.shopping_location_id,
            open: Number(entry.open),
            opened_date: entry.opened_date,
            note: entry.note,
          }),
        );
        amount = 0;
      }
    }

    return transactionId;
  });
}
