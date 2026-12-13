// Owner WP: P5-07
/** Stock booking calls of the stock overview and stock entries pages (typed `/api` client). */
import { api } from "@/client/api";

interface BookingRow {
  readonly id?: number | null;
  readonly transaction_id?: string | null;
}

function first(rows: unknown): BookingRow {
  return (Array.isArray(rows) ? rows[0] : undefined) ?? {};
}

export interface ConsumeBody {
  readonly amount: number;
  readonly spoiled?: boolean;
  readonly allow_subproduct_substitution?: boolean;
  readonly location_id?: number | null;
  readonly stock_entry_id?: string;
  readonly exact_amount?: boolean;
}

/** `POST stock/products/{id}/consume`; answers the first booking row. */
export async function consumeProduct(productId: number, body: ConsumeBody): Promise<BookingRow> {
  const { data } = await api.POST("/stock/products/{productId}/consume", {
    params: { path: { productId } },
    body: body as never,
  });
  return first(data);
}

export interface OpenBody {
  readonly amount: number;
  readonly allow_subproduct_substitution?: boolean;
  readonly stock_entry_id?: string;
}

/** `POST stock/products/{id}/open`; answers the first booking row. */
export async function openProduct(productId: number, body: OpenBody): Promise<BookingRow> {
  const { data } = await api.POST("/stock/products/{productId}/open", {
    params: { path: { productId } },
    body: body as never,
  });
  return first(data);
}

/** Legacy `UndoStockTransaction`. */
export async function undoTransaction(transactionId: string): Promise<void> {
  await api.POST("/stock/transactions/{transactionId}/undo", {
    params: { path: { transactionId } },
    body: {} as never,
  });
}

/** Legacy `UndoStockBookingEntry`. */
export async function undoBooking(bookingId: number): Promise<void> {
  await api.POST("/stock/bookings/{bookingId}/undo", {
    params: { path: { bookingId } },
    body: {} as never,
  });
}

/** The default consume location of a product after opening it (legacy "Moved to %1$s" info). */
export async function movedOnOpenLocation(productId: number): Promise<string | null> {
  const { data } = await api.GET("/stock/products/{productId}", {
    params: { path: { productId } },
  });
  const details = data as
    | { product?: { move_on_open?: unknown }; default_consume_location?: { name?: string } | null }
    | undefined;
  const move = details?.product?.move_on_open;
  return (move === 1 || move === "1") && details?.default_consume_location
    ? (details.default_consume_location.name ?? null)
    : null;
}

export interface StockEntryBody {
  readonly amount: number;
  readonly best_before_date: string;
  readonly purchased_date: string;
  readonly price: string | null;
  readonly open: boolean;
  readonly shopping_location_id?: number | null;
  readonly location_id: number | null;
  readonly note: string;
}

/** `PUT stock/entry/{id}`; answers the first transaction row. */
export async function saveStockEntry(entryId: number, body: StockEntryBody): Promise<BookingRow> {
  const { data } = await api.PUT("/stock/entry/{entryId}", {
    params: { path: { entryId } },
    body: body as never,
  });
  return first(data);
}
