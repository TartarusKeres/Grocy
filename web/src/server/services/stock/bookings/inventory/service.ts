// Owner WP: P2-07
import "server-only";

import {
  NotFoundError,
  NotImplementedError,
  ValidationError,
  type RequestContext,
} from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import { getProductDetails } from "@/server/services/stock/queries";

import { addProduct } from "../add";
import {
  TRANSACTION_TYPE,
  isLooseNull,
  productExists,
  type BookingOptions,
  type BookingValue,
} from "../common";

/** The parameters of StockService::InventoryProduct after `$productId`. */
export interface InventoryProductInput {
  /** The new total amount (gross, incl. the container, for tare weight products). */
  newAmount: number;
  bestBeforeDate?: string | null;
  locationId?: BookingValue;
  /** Default: the product's last purchase price. */
  price?: BookingValue;
  /** Default: the product's last shopping location. */
  shoppingLocationId?: BookingValue;
  /** Default: today. */
  purchasedDate?: string | null;
  stockLabelType?: number | string;
  note?: BookingValue;
}

/**
 * Books the decrease of an inventory: legacy
 * `ConsumeProduct($productId, $amount, false, TRANSACTION_TYPE_INVENTORY_CORRECTION)`.
 * Returns the transaction id.
 */
export type InventoryConsume = (
  ctx: RequestContext,
  productId: number,
  amount: number,
  options: BookingOptions,
) => Promise<string>;

/**
 * `consumeProduct` is built by P2-08 (bookings/consume). Until it lands, a decrease throws.
 * Not implemented (WP P2-08): replace this with a call to P2-08's `consumeProduct` (spoiled false,
 * transaction type inventory-correction, all other parameters default) and drop the `consume` option.
 */
const consumeNotYetPorted: InventoryConsume = () =>
  Promise.reject(new NotImplementedError("P2-08", "inventory decrease needs consumeProduct"));

type Details = {
  product: { enable_tare_weight_handling: unknown; tare_weight: unknown };
  stock_amount: unknown;
  last_price: unknown;
  last_shopping_location_id: unknown;
};

const num = (v: unknown): number => (v === null || v === undefined || v === "" ? 0 : Number(v));

/**
 * Port of StockService::InventoryProduct (services/StockService.php:946-1008): books the difference
 * to the current stock amount as an `inventory-correction` purchase (more) or consumption (less).
 * Returns the transaction id.
 */
export async function inventoryProduct(
  ctx: RequestContext,
  productId: number,
  input: InventoryProductInput,
  options: BookingOptions & { consume?: InventoryConsume } = {},
): Promise<string> {
  return withTransaction(async () => {
    if (!(await productExists(createRepository(ctx), productId))) {
      // services/StockService.php:950
      throw new NotFoundError("Product does not exist or is inactive");
    }

    const details = (await getProductDetails(ctx, productId)) as unknown as Details;
    const price =
      input.price === undefined || input.price === null ? details.last_price : input.price;
    const shoppingLocationId =
      input.shoppingLocationId === undefined || input.shoppingLocationId === null
        ? details.last_shopping_location_id
        : input.shoppingLocationId;
    const purchasedDate = isLooseNull(input.purchasedDate)
      ? ctx.clock.today()
      : input.purchasedDate;

    // Tare weight handling: the new amount and the stock amount both include the container
    const tare = num(details.product.enable_tare_weight_handling) === 1;
    const containerWeight = tare ? num(details.product.tare_weight) : 0;
    const stockAmount = num(details.stock_amount);
    const newAmount = Number(input.newAmount);

    if (newAmount === stockAmount + containerWeight) {
      // services/StockService.php:983
      throw new ValidationError("The new amount cannot equal the current stock amount");
    }
    if (newAmount > stockAmount + containerWeight) {
      const bookingAmount = tare ? newAmount : newAmount - stockAmount;
      return addProduct(
        ctx,
        productId,
        {
          amount: bookingAmount,
          bestBeforeDate: input.bestBeforeDate ?? null,
          transactionType: TRANSACTION_TYPE.INVENTORY_CORRECTION,
          purchasedDate,
          price: price as BookingValue,
          locationId: input.locationId ?? null,
          shoppingLocationId: shoppingLocationId as BookingValue,
          stockLabelType: input.stockLabelType ?? 0,
          addExactAmount: false,
          note: input.note ?? null,
        },
        options,
      );
    }
    const bookingAmount = tare ? newAmount : stockAmount - newAmount;
    return (options.consume ?? consumeNotYetPorted)(ctx, productId, bookingAmount, options);
  });
}
