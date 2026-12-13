// Owner WP: P2-08
import "server-only";

import { NotFoundError, ValidationError, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";

import {
  TRANSACTION_TYPE,
  addDays,
  bookingIds,
  bookingUserId,
  isLooseNull,
  productExists,
  stockLogRow,
  stockRow,
  type BookingOptions,
  type BookingValue,
} from "../common";
import {
  DEFAULT_STOCK_ENTRY,
  amountValue,
  autoAddMissingProducts,
  stockAmountSum,
  stockEntries,
  subProductFactor,
} from "../consume/shared";
import { transferProduct } from "../transfer";

/** The parameters of StockService::OpenProduct after `$productId`. */
export interface OpenProductInput {
  amount: number;
  locationId?: BookingValue;
  /** A `stock_id`, or `"default"` (every unopened entry, in default consume order). */
  specificStockEntryId?: string;
  transactionId?: string | null;
  allowSubproductSubstitution?: boolean;
}

const num = (v: unknown): number => (v === null || v === undefined || v === "" ? 0 : Number(v));

/**
 * Port of StockService::OpenProduct (services/StockService.php:1010-1192) without label reprinting
 * (ADR-011): marks `amount` of the unopened stock as opened, splitting an entry when needed. The
 * due date becomes today + `default_best_before_days_after_open` (never later than the original),
 * and with `move_on_open` the opened entry is transferred to the default consume location.
 * Returns the transaction id.
 */
export async function openProduct(
  ctx: RequestContext,
  productId: number,
  input: OpenProductInput,
  options: BookingOptions = {},
): Promise<string> {
  return withTransaction(async () => {
    const repository = createRepository(ctx);
    const newId = bookingIds(ctx, options);
    let amount = Number(input.amount);
    const locationId = input.locationId ?? null;
    const allowSubproductSubstitution = input.allowSubproductSubstitution ?? false;

    if (!(await productExists(repository, productId))) {
      // services/StockService.php:1014
      throw new NotFoundError("Product does not exist or is inactive");
    }
    const product = (await repository.findById("products", productId))!;
    if (num(product.disable_open) === 1) {
      // services/StockService.php:1021
      throw new ValidationError("Product can't be opened");
    }

    const entries = await stockEntries(ctx, productId, {
      locationId,
      excludeOpened: true,
      allowSubproductSubstitution,
      specificStockEntryId: DEFAULT_STOCK_ENTRY,
    });
    if (num(product.enable_tare_weight_handling) === 1) {
      // services/StockService.php:1029
      throw new ValidationError("Opening tare weight handling enabled products is not supported");
    }

    const unopened = await stockAmountSum(
      ctx,
      locationId === null
        ? { product_id: productId, open: 0 }
        : { product_id: productId, open: 0, location_id: Number(locationId) },
    );
    if (amount > unopened) {
      // services/StockService.php:1042
      throw new ValidationError(
        "Amount to be opened cannot be > current unopened stock amount (if supplied, at the desired location)",
      );
    }

    const specific = input.specificStockEntryId ?? DEFAULT_STOCK_ENTRY;
    const potential =
      specific === DEFAULT_STOCK_ENTRY
        ? entries
        : entries.filter((e) => String(e.stock_id) === String(specific));

    const transactionId = input.transactionId ?? newId();
    const userId = bookingUserId(ctx);
    const today = ctx.clock.today();
    const daysAfterOpen = num(product.default_best_before_days_after_open);

    for (const entry of potential) {
      if (amount === 0) break;

      let newBestBeforeDate: BookingValue = entry.best_before_date;
      if (daysAfterOpen > 0) {
        newBestBeforeDate = addDays(today, daysAfterOpen);
        // The new due date should never be later than the original one (PHP: strtotime(null) is
        // false, so an entry without a due date keeps it)
        if (
          isLooseNull(entry.best_before_date) ||
          newBestBeforeDate > String(entry.best_before_date)
        ) {
          newBestBeforeDate = entry.best_before_date;
        }
      }

      if (allowSubproductSubstitution && Number(entry.product_id) !== productId) {
        // A sub product will be used -> use QU conversions
        const factor = await subProductFactor(ctx, entry.product_id, product.qu_id_stock);
        if (factor !== null) amount = amount * factor;
      }

      const entryAmount = Number(entry.amount);
      const whole = amount >= entryAmount;
      let openedAmount: number;
      if (whole) {
        // Mark the whole stock entry as opened
        openedAmount = entryAmount;
      } else {
        // Split the stock entry: the rest stays unopened in a new entry
        openedAmount = amount;
        await repository.insert(
          "stock",
          stockRow({
            product_id: entry.product_id,
            amount: amountValue(entryAmount - amount),
            best_before_date: entry.best_before_date,
            purchased_date: entry.purchased_date,
            location_id: entry.location_id,
            shopping_location_id: entry.shopping_location_id,
            stock_id: newId(),
            price: entry.price,
            note: entry.note,
          }),
        );
      }

      await repository.insert(
        "stock_log",
        stockLogRow({
          product_id: entry.product_id,
          amount: amountValue(openedAmount),
          best_before_date: entry.best_before_date,
          purchased_date: entry.purchased_date,
          stock_id: entry.stock_id,
          location_id: entry.location_id,
          shopping_location_id: entry.shopping_location_id,
          transaction_type: TRANSACTION_TYPE.PRODUCT_OPENED,
          price: entry.price,
          opened_date: today,
          transaction_id: transactionId,
          user_id: userId,
          note: entry.note,
        }),
      );

      await repository.update("stock_next_use", { id: entry.id }, {
        ...(whole ? {} : { amount: amountValue(openedAmount) }),
        open: 1,
        opened_date: today,
        best_before_date: newBestBeforeDate,
      } as never);

      if (whole) amount -= entryAmount;
      else amount = 0;

      if (num(product.move_on_open) === 1) {
        const locationIdTo = product.default_consume_location_id;
        // PHP `!empty($locationIdTo) && $locationIdTo != $stockEntry->location_id`
        if (
          !isLooseNull(locationIdTo) &&
          Number(locationIdTo) !== 0 &&
          Number(locationIdTo) !== Number(entry.location_id)
        ) {
          await transferProduct(
            ctx,
            entry.product_id,
            {
              amount: openedAmount,
              locationIdFrom: Number(entry.location_id),
              locationIdTo: Number(locationIdTo),
              specificStockEntryId: entry.stock_id,
              transactionId,
            },
            { newId },
          );
        }
      }
    }

    await autoAddMissingProducts(ctx, userId);
    return transactionId;
  });
}
