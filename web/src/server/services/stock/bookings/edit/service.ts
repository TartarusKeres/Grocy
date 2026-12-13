// Owner WP: P2-07
import "server-only";

import { NotFoundError, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";

import {
  TRANSACTION_TYPE,
  bookingIds,
  bookingUserId,
  stockLogRow,
  type BookingOptions,
  type BookingValue,
} from "../common";
import { compactStockEntries } from "../compact";

/** The parameters of StockService::EditStockEntry after `$stockRowId`. */
export interface EditStockEntryInput {
  amount: number;
  bestBeforeDate: BookingValue;
  locationId: BookingValue;
  shoppingLocationId: BookingValue;
  price: BookingValue;
  open: unknown;
  purchasedDate: BookingValue;
  note?: BookingValue;
}

/** PHP `boolval()`. */
function boolval(value: unknown): boolean {
  return !(
    value === false ||
    value === null ||
    value === undefined ||
    value === 0 ||
    value === "" ||
    value === "0" ||
    (typeof value === "number" && Number.isNaN(value))
  );
}

/**
 * Port of StockService::EditStockEntry (services/StockService.php:557-630): logs the entry before
 * (`stock-edit-old`) and after (`stock-edit-new`) the change with one correlation and transaction
 * id, then compacts the product's entries. Returns the transaction id.
 *
 * The `stock-edit-new` row is built from the updated row (LessQL `Row::update` writes the new values
 * into the row object), so its purchased_date, opened_date and note are the new ones.
 */
export async function editStockEntry(
  ctx: RequestContext,
  stockRowId: number,
  input: EditStockEntryInput,
  options: BookingOptions = {},
): Promise<string> {
  return withTransaction(async () => {
    const repository = createRepository(ctx);
    const newId = bookingIds(ctx, options);

    const stock = await repository.findById("stock", stockRowId);
    if (!stock) {
      // services/StockService.php:562
      throw new NotFoundError("Stock does not exist");
    }

    const correlationId = newId();
    const transactionId = newId();
    const userId = bookingUserId(ctx);
    await repository.insert(
      "stock_log",
      stockLogRow({
        product_id: stock.product_id,
        amount: stock.amount,
        best_before_date: stock.best_before_date,
        purchased_date: stock.purchased_date,
        stock_id: stock.stock_id,
        transaction_type: TRANSACTION_TYPE.STOCK_EDIT_OLD,
        price: stock.price,
        opened_date: stock.opened_date,
        location_id: stock.location_id,
        shopping_location_id: stock.shopping_location_id,
        correlation_id: correlationId,
        transaction_id: transactionId,
        stock_row_id: stock.id,
        user_id: userId,
        note: stock.note,
      }),
    );

    let openedDate: BookingValue = stock.opened_date;
    const open = boolval(input.open);
    // PHP `$openedDate == null`: '' counts as not opened
    if (open && (openedDate === null || openedDate === "")) openedDate = ctx.clock.today();
    else if (!open) openedDate = null;

    const note = input.note ?? null;
    await repository.update("stock", { id: stock.id }, {
      amount: input.amount,
      price: input.price,
      best_before_date: input.bestBeforeDate,
      location_id: input.locationId,
      shopping_location_id: input.shoppingLocationId,
      opened_date: openedDate,
      open: open ? 1 : 0,
      purchased_date: input.purchasedDate,
      note,
    } as never);

    await repository.insert(
      "stock_log",
      stockLogRow({
        product_id: stock.product_id,
        amount: input.amount,
        best_before_date: input.bestBeforeDate,
        purchased_date: input.purchasedDate,
        stock_id: stock.stock_id,
        transaction_type: TRANSACTION_TYPE.STOCK_EDIT_NEW,
        price: input.price,
        opened_date: openedDate,
        location_id: input.locationId,
        shopping_location_id: input.shoppingLocationId,
        correlation_id: correlationId,
        transaction_id: transactionId,
        stock_row_id: stock.id,
        user_id: userId,
        note,
      }),
    );

    await compactStockEntries(ctx, stock.product_id);
    return transactionId;
  });
}
