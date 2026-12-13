// Owner WP: P2-08
import "server-only";

import { GrocyError, NotFoundError, type RequestContext, type TableRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";

import { TRANSACTION_TYPE, isLooseNull, phpFloat, stockRow } from "../common";

type LogRow = TableRow<"stock_log">;

/** services/StockService.php:1521, 1578, 1655 */
const BOOKING_NOT_FOUND = "Booking does not exist or was already undone";

/**
 * Port of StockService::UndoBooking (services/StockService.php:1516-1699): reverts one stock_log
 * row and marks it undone. A booking with a correlation id (transfer, stock edit) undoes all of
 * its correlated bookings, newest first, unless `skipCorrelatedBookings`.
 */
export async function undoBooking(
  ctx: RequestContext,
  bookingId: number | string,
  skipCorrelatedBookings = false,
): Promise<void> {
  await withTransaction(() => undoOne(ctx, Number(bookingId), skipCorrelatedBookings));
}

/**
 * Port of StockService::UndoTransaction (services/StockService.php:1701-1714): undoes every not yet
 * undone booking of the transaction, newest first.
 */
export async function undoTransaction(ctx: RequestContext, transactionId: string): Promise<void> {
  await withTransaction(async () => {
    const bookings = await createRepository(ctx).find(
      "stock_log",
      { undone: 0, transaction_id: transactionId },
      { sort: [["id", "desc"]] },
    );
    if (bookings.length === 0) {
      // services/StockService.php:1707
      throw new NotFoundError("This transaction was not found or already undone");
    }
    for (const booking of bookings) await undoOne(ctx, booking.id, true);
  });
}

async function undoOne(
  ctx: RequestContext,
  bookingId: number,
  skipCorrelated: boolean,
): Promise<void> {
  const repository = createRepository(ctx);
  const log = await repository.findOne("stock_log", { id: bookingId, undone: 0 });
  if (!log) {
    // services/StockService.php:1521
    throw new NotFoundError(BOOKING_NOT_FOUND);
  }

  // Undo all correlated bookings first, newest first
  if (!skipCorrelated && !isLooseNull(log.correlation_id)) {
    const correlated = await repository.find(
      "stock_log",
      { undone: 0, correlation_id: log.correlation_id },
      { sort: [["id", "desc"]] },
    );
    for (const booking of correlated) await undoOne(ctx, booking.id, true);
    return;
  }

  // Legacy: `stock_id = :1 AND id != :2 AND (correlation_id IS NOT NULL OR correlation_id != :3)
  // AND id > :2 AND undone = 0`; the OR reduces to `correlation_id IS NOT NULL` (raw: '' counts).
  const subsequent = isLooseNull(log.stock_id)
    ? 0
    : await createRepository(ctx, { raw: true }).count("stock_log", {
        stock_id: log.stock_id,
        id: { $gt: log.id },
        correlation_id: { $ne: null },
        undone: 0,
      } as never);
  if (subsequent > 0) {
    // services/StockService.php:1539
    throw new GrocyError("Booking has subsequent dependent bookings, undo not possible");
  }

  const type = log.transaction_type;
  const amount = Number(log.amount);
  const markUndone = () =>
    repository.update("stock_log", { id: log.id }, {
      undone: 1,
      undone_timestamp: ctx.clock.nowLocalString(),
    } as never);

  if (
    type === TRANSACTION_TYPE.PURCHASE ||
    (type === TRANSACTION_TYPE.INVENTORY_CORRECTION && amount > 0)
  ) {
    // Remove the corresponding stock entry
    await repository.delete("stock", { stock_id: log.stock_id } as never);
  } else if (
    type === TRANSACTION_TYPE.CONSUME ||
    (type === TRANSACTION_TYPE.INVENTORY_CORRECTION && amount < 0)
  ) {
    // Add the corresponding amount back to stock
    await repository.insert(
      "stock",
      stockRow({
        product_id: log.product_id,
        amount: phpFloat(amount * -1),
        best_before_date: log.best_before_date,
        purchased_date: log.purchased_date,
        stock_id: log.stock_id,
        price: log.price,
        opened_date: log.opened_date,
        open: log.opened_date !== null ? 1 : 0,
        location_id: log.location_id,
        note: log.note,
        shopping_location_id: log.shopping_location_id,
      }),
    );
  } else if (type === TRANSACTION_TYPE.TRANSFER_TO) {
    const stock = await atLocation(ctx, log);
    if (!stock) {
      // services/StockService.php:1578
      throw new NotFoundError(BOOKING_NOT_FOUND);
    }
    const newAmount = phpFloat(Number(stock.amount) - amount);
    if (newAmount === 0) await repository.delete("stock", { id: stock.id });
    else await repository.update("stock", { id: stock.id }, { amount: newAmount });
  } else if (type === TRANSACTION_TYPE.TRANSFER_FROM) {
    const stock = await atLocation(ctx, log);
    if (!stock) {
      // Legacy creates the entry without location_id and open
      await repository.insert(
        "stock",
        stockRow({
          product_id: log.product_id,
          amount: phpFloat(amount * -1),
          best_before_date: log.best_before_date,
          purchased_date: log.purchased_date,
          stock_id: log.stock_id,
          price: log.price,
          opened_date: log.opened_date,
          note: log.note,
          shopping_location_id: log.shopping_location_id,
        }),
      );
    } else {
      await repository.update(
        "stock",
        { id: stock.id },
        { amount: phpFloat(Number(stock.amount) - amount) },
      );
    }
  } else if (type === TRANSACTION_TYPE.PRODUCT_OPENED) {
    // Remove the opened flag from the corresponding entry (LessQL `->limit(1)->update()`: the
    // first matching row). `purchased_date = NULL` never matches in SQL.
    const stock =
      log.purchased_date === null
        ? null
        : await repository.findOne("stock", {
            stock_id: log.stock_id,
            amount: log.amount,
            purchased_date: log.purchased_date,
          } as never);
    if (stock) {
      await repository.update("stock", { id: stock.id }, {
        open: 0,
        opened_date: null,
        best_before_date: log.best_before_date,
      } as never);
    }
  } else if (type === TRANSACTION_TYPE.STOCK_EDIT_NEW) {
    // No action needed
  } else if (type === TRANSACTION_TYPE.STOCK_EDIT_OLD) {
    const stock =
      log.stock_row_id === null ? null : await repository.findById("stock", log.stock_row_id);
    if (!stock) {
      // services/StockService.php:1655
      throw new NotFoundError(BOOKING_NOT_FOUND);
    }
    const openedDate = isLooseNull(log.opened_date) ? null : log.opened_date;
    await repository.update("stock", { id: stock.id }, {
      amount: log.amount,
      best_before_date: log.best_before_date,
      purchased_date: log.purchased_date,
      price: log.price,
      location_id: log.location_id,
      open: openedDate === null ? 0 : 1,
      opened_date: openedDate,
      note: log.note,
    } as never);
  } else {
    // services/StockService.php:1696
    throw new GrocyError("This booking cannot be undone");
  }

  await markUndone();
}

/** `stock()->where('stock_id = :1 AND location_id = :2', ...)->fetch()`: the first such entry. */
async function atLocation(ctx: RequestContext, log: LogRow): Promise<TableRow<"stock"> | null> {
  if (log.stock_id === null || log.location_id === null) return null;
  return createRepository(ctx).findOne("stock", {
    stock_id: log.stock_id,
    location_id: log.location_id,
  } as never);
}
