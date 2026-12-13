// Owner WP: P2-08
import "server-only";

import {
  GrocyError,
  NotFoundError,
  ValidationError,
  type RequestContext,
} from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import { getProductDetails } from "@/server/services/stock/queries";

import {
  TRANSACTION_TYPE,
  bookingIds,
  bookingUserId,
  locationExists,
  productExists,
  stockLogRow,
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
} from "./shared";

/** The parameters of StockService::ConsumeProduct after `$productId`. */
export interface ConsumeProductInput {
  /** Net amount; for tare weight products the new gross amount (see `consumeExactAmount`). */
  amount: number;
  spoiled?: boolean;
  /** Default `consume`; `inventory-correction` is the only other valid type. */
  transactionType?: string;
  /** A `stock_id`, or `"default"` (every entry, in default consume order). */
  specificStockEntryId?: string;
  recipeId?: BookingValue;
  locationId?: BookingValue;
  transactionId?: string | null;
  allowSubproductSubstitution?: boolean;
  /** Tare weight products: `amount` is the net amount to consume, not the new gross amount. */
  consumeExactAmount?: boolean;
}

type Details = {
  product: { enable_tare_weight_handling: unknown; tare_weight: unknown; qu_id_stock: unknown };
  stock_amount: unknown;
};

const num = (v: unknown): number => (v === null || v === undefined || v === "" ? 0 : Number(v));

/**
 * Port of StockService::ConsumeProduct (services/StockService.php:396-555): removes `amount` from
 * the product's stock entries in default consume order (`stock_next_use`), logging one stock_log
 * row per touched entry. Returns the transaction id.
 */
export async function consumeProduct(
  ctx: RequestContext,
  productId: number,
  input: ConsumeProductInput,
  options: BookingOptions = {},
): Promise<string> {
  return withTransaction(async () => {
    const repository = createRepository(ctx);
    const newId = bookingIds(ctx, options);
    let amount = Number(input.amount);
    const locationId = input.locationId ?? null;
    const transactionType = input.transactionType ?? TRANSACTION_TYPE.CONSUME;
    const allowSubproductSubstitution = input.allowSubproductSubstitution ?? false;

    if (!(await productExists(repository, productId))) {
      // services/StockService.php:400
      throw new NotFoundError("Product does not exist or is inactive");
    }
    if (!(amount > 0)) {
      // services/StockService.php:405
      throw new ValidationError("Amount can't be <= 0");
    }
    if (locationId !== null && !(await locationExists(repository, locationId))) {
      // services/StockService.php:410
      throw new NotFoundError("Location does not exist");
    }

    const details = (await getProductDetails(ctx, productId)) as unknown as Details;
    const product = details.product;

    // Tare weight handling: the given amount is the new gross amount (incl. the container)
    if (num(product.enable_tare_weight_handling) === 1) {
      const tareWeight = num(product.tare_weight);
      const stockAmount = num(details.stock_amount);
      if (input.consumeExactAmount) amount = stockAmount + tareWeight - amount;
      if (amount < tareWeight) {
        // services/StockService.php:426
        throw new ValidationError("The amount cannot be lower than the defined tare weight");
      }
      amount = Math.abs(amount - stockAmount - tareWeight);
    }

    if (
      transactionType !== TRANSACTION_TYPE.CONSUME &&
      transactionType !== TRANSACTION_TYPE.INVENTORY_CORRECTION
    ) {
      // services/StockService.php:553
      throw new GrocyError(
        `Transaction type ${transactionType} is not valid (StockService.ConsumeProduct)`,
      );
    }

    const entries = await stockEntries(ctx, productId, {
      locationId,
      excludeOpened: false,
      allowSubproductSubstitution,
      specificStockEntryId: input.specificStockEntryId ?? DEFAULT_STOCK_ENTRY,
    });
    const total = await stockAmountSum(
      ctx,
      locationId === null
        ? { product_id: productId }
        : { product_id: productId, location_id: Number(locationId) },
    );
    if (amount > total) {
      // services/StockService.php:451
      throw new ValidationError(
        "Amount to be consumed cannot be > current unopened stock amount (if supplied, at the desired location)",
      );
    }

    const transactionId = input.transactionId ?? newId();
    const userId = bookingUserId(ctx);
    const usedDate = ctx.clock.today();
    const spoiled = input.spoiled ? 1 : 0;
    const recipeId = input.recipeId ?? null;

    let factor: number | null = null;
    for (const entry of entries) {
      if (amount === 0) break;

      const isSubProduct = allowSubproductSubstitution && Number(entry.product_id) !== productId;
      if (isSubProduct) {
        // A sub product will be used -> use QU conversions
        factor = await subProductFactor(ctx, entry.product_id, product.qu_id_stock);
        if (factor !== null) amount = amount * factor;
      }

      const entryAmount = Number(entry.amount);
      const take = amount >= entryAmount ? entryAmount : amount;
      await repository.insert(
        "stock_log",
        stockLogRow({
          product_id: entry.product_id,
          amount: amountValue(take * -1),
          best_before_date: entry.best_before_date,
          purchased_date: entry.purchased_date,
          used_date: usedDate,
          spoiled,
          stock_id: entry.stock_id,
          transaction_type: transactionType as typeof TRANSACTION_TYPE.CONSUME,
          price: entry.price,
          opened_date: entry.opened_date,
          recipe_id: recipeId,
          transaction_id: transactionId,
          user_id: userId,
          location_id: entry.location_id,
          note: entry.note,
          shopping_location_id: entry.shopping_location_id,
        }),
      );

      if (amount >= entryAmount) {
        // Take the whole stock entry
        await repository.delete("stock_next_use", { id: entry.id });
        amount -= entryAmount;
        if (isSubProduct && factor !== null) {
          // Convert the rest amount back to the parent product for the next round
          amount = amount / factor;
        }
      } else {
        // Split the stock entry: the rest stays
        await repository.update(
          "stock_next_use",
          { id: entry.id },
          { amount: amountValue(entryAmount - amount) },
        );
        amount = 0;
      }
    }

    await autoAddMissingProducts(ctx, userId);
    return transactionId;
  });
}
