// Owner WP: P2-07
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
  NEVER_DUE_DATE,
  STOCK_LABEL_TYPE,
  TRANSACTION_TYPE,
  addDays,
  bookingIds,
  bookingUserId,
  isLooseNull,
  locationExists,
  productExists,
  stockLogRow,
  stockRow,
  type BookingOptions,
  type BookingValue,
} from "../common";
import { compactStockEntries } from "../compact";

/** The parameters of StockService::AddProduct after `$productId`. */
export interface AddProductInput {
  amount: number;
  /** `null` (or `''`): the product's default due date (location freezer rules apply). */
  bestBeforeDate?: string | null;
  /** Default `purchase`. Only `purchase`, `inventory-correction` and `self-production` are valid. */
  transactionType?: string;
  purchasedDate?: string | null;
  price?: BookingValue;
  locationId?: BookingValue;
  shoppingLocationId?: BookingValue;
  /** Reuse a transaction id (legacy `&$transactionId`); a new one is generated when null. */
  transactionId?: string | null;
  /** 0 = none, 1 = single label, 2 = one stock entry per unit. Labels themselves are dropped. */
  stockLabelType?: number | string;
  /** Tare weight products: `amount` is the amount to add, not the new gross amount. */
  addExactAmount?: boolean;
  note?: BookingValue;
}

type Details = {
  product: {
    enable_tare_weight_handling: unknown;
    tare_weight: unknown;
    default_best_before_days: unknown;
    default_best_before_days_after_freezing: unknown;
  };
  stock_amount: unknown;
};

const num = (v: unknown): number => (v === null || v === undefined || v === "" ? 0 : Number(v));

/**
 * Port of StockService::AddProduct (services/StockService.php:112-306) without label printing
 * (ADR-011) and userfields. Returns the transaction id. Runs in one transaction and compacts the
 * product's stock entries afterwards, like legacy.
 */
export async function addProduct(
  ctx: RequestContext,
  productId: number,
  input: AddProductInput,
  options: BookingOptions = {},
): Promise<string> {
  return withTransaction(async () => {
    const repository = createRepository(ctx);
    const newId = bookingIds(ctx, options);

    if (!(await productExists(repository, productId))) {
      // services/StockService.php:116
      throw new NotFoundError("Product does not exist or is inactive");
    }

    let amount = Number(input.amount);
    if (!(amount > 0)) {
      // services/StockService.php:122
      throw new ValidationError("Amount can't be <= 0");
    }

    const details = (await getProductDetails(ctx, productId)) as unknown as Details;
    const product = details.product;
    const stockAmount = num(details.stock_amount);

    // Tare weight handling: the given amount is the new gross amount (incl. the container)
    if (num(product.enable_tare_weight_handling) === 1) {
      const tareWeight = num(product.tare_weight);
      if (input.addExactAmount) amount = stockAmount + tareWeight + amount;
      if (amount <= tareWeight + stockAmount) {
        // services/StockService.php:141
        throw new ValidationError(
          "The amount cannot be lower or equal than the defined tare weight + current stock amount",
        );
      }
      amount = amount - stockAmount - tareWeight;
    }

    const locationId = input.locationId ?? null;
    let bestBeforeDate: BookingValue = input.bestBeforeDate ?? null;
    if (isLooseNull(bestBeforeDate)) {
      if (locationId !== null && !(await locationExists(repository, locationId))) {
        // services/StockService.php:153
        throw new NotFoundError("Location does not exist");
      }
      const location =
        locationId === null
          ? null
          : await repository.findOne("locations", { id: Number(locationId) });
      const today = ctx.clock.today();
      const afterFreezing = num(product.default_best_before_days_after_freezing);
      const defaultDays = num(product.default_best_before_days);
      if (
        ctx.config.isFeatureEnabled("STOCK_PRODUCT_FREEZING") &&
        location !== null &&
        num(location.is_freezer) === 1 &&
        afterFreezing >= -1
      ) {
        bestBeforeDate = afterFreezing === -1 ? NEVER_DUE_DATE : addDays(today, afterFreezing);
      } else if (defaultDays === -1) {
        bestBeforeDate = NEVER_DUE_DATE;
      } else if (defaultDays > 0) {
        bestBeforeDate = addDays(today, defaultDays);
      } else {
        bestBeforeDate = today;
      }
    }

    const transactionType = input.transactionType ?? TRANSACTION_TYPE.PURCHASE;
    if (
      transactionType !== TRANSACTION_TYPE.PURCHASE &&
      transactionType !== TRANSACTION_TYPE.INVENTORY_CORRECTION &&
      transactionType !== TRANSACTION_TYPE.SELF_PRODUCTION
    ) {
      // services/StockService.php:304
      throw new GrocyError(
        `Transaction type ${transactionType} is not valid (StockService.AddProduct)`,
      );
    }

    const transactionId = input.transactionId ?? newId();
    const userId = bookingUserId(ctx);
    const common = {
      product_id: productId,
      best_before_date: bestBeforeDate,
      purchased_date: input.purchasedDate ?? null,
      price: input.price ?? null,
      location_id: locationId,
      shopping_location_id: input.shoppingLocationId ?? null,
      note: input.note ?? null,
    };
    const book = async (entryAmount: number, stockId: string) => {
      await repository.insert(
        "stock_log",
        stockLogRow({
          ...common,
          amount: entryAmount,
          stock_id: stockId,
          transaction_type: transactionType,
          transaction_id: transactionId,
          user_id: userId,
        }),
      );
      await repository.insert(
        "stock",
        stockRow({ ...common, amount: entryAmount, stock_id: stockId }),
      );
    };

    if (num(input.stockLabelType) === STOCK_LABEL_TYPE.PER_UNIT) {
      // Label per unit => one stock entry per (whole) unit
      for (let i = 1; i <= amount; i++) await book(1, newId("x"));
    } else {
      await book(amount, newId());
    }

    await compactStockEntries(ctx, productId);
    return transactionId;
  });
}
