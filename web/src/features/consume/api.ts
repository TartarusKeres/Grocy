// Owner WP: P5-09
/** API calls of the consume page (legacy `Grocy.Api.*` calls in consume.js). */
import { useQuery } from "@tanstack/react-query";

import { api, queryKeys } from "@/client/api";

import type { consumeBody, openBody } from "./logic";
import type { StockEntryRow, StockLocationRow } from "./types";

interface BookingResult {
  readonly transaction_id?: string | null;
}

function transactionIdOf(data: unknown): string {
  const rows = (Array.isArray(data) ? data : []) as BookingResult[];
  return String(rows[0]?.transaction_id ?? "");
}

/** `GET stock/products/{id}/locations?include_sub_products=true`. */
export function useStockLocations(productId: number | null) {
  return useQuery({
    queryKey: queryKeys.stock("products", productId, "locations"),
    queryFn: async () => {
      const { data } = await api.GET("/stock/products/{productId}/locations", {
        params: { path: { productId: productId as number }, query: { include_sub_products: true } },
      });
      return (data ?? []) as unknown as StockLocationRow[];
    },
    enabled: productId !== null,
  });
}

/** `GET stock/products/{id}/entries?include_sub_products=true`. */
export function useStockEntries(productId: number | null) {
  return useQuery({
    queryKey: queryKeys.stock("products", productId, "entries"),
    queryFn: async () => {
      const { data } = await api.GET("/stock/products/{productId}/entries", {
        params: { path: { productId: productId as number }, query: { include_sub_products: true } },
      });
      return (data ?? []) as unknown as StockEntryRow[];
    },
    enabled: productId !== null,
  });
}

/** The `product_barcodes` row of a scanned barcode (amount / unit defaults), null when none. */
export async function fetchBarcodeDefaults(
  barcode: string,
): Promise<{ amount: number | null; qu_id: number | null } | null> {
  const { data } = await api.GET("/objects/{entity}", {
    params: { path: { entity: "product_barcodes" }, query: { "query[]": [`barcode=${barcode}`] } },
  });
  const row = (Array.isArray(data) ? data[0] : undefined) as
    { amount?: unknown; qu_id?: unknown } | undefined;
  if (!row) return null;
  const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
  return { amount: num(row.amount), qu_id: num(row.qu_id) };
}

/** `POST stock/products/{id}/consume`; returns the transaction id. */
export async function consumeProduct(
  productId: number,
  body: ReturnType<typeof consumeBody>,
): Promise<string> {
  const { data } = await api.POST("/stock/products/{productId}/consume", {
    params: { path: { productId } },
    body,
  });
  return transactionIdOf(data);
}

/** `POST stock/products/{id}/open`; returns the transaction id. */
export async function openProduct(
  productId: number,
  body: ReturnType<typeof openBody>,
): Promise<string> {
  const { data } = await api.POST("/stock/products/{productId}/open", {
    params: { path: { productId } },
    body,
  });
  return transactionIdOf(data);
}

/** `POST stock/transactions/{id}/undo`. */
export async function undoTransaction(transactionId: string): Promise<void> {
  await api.POST("/stock/transactions/{transactionId}/undo", {
    params: { path: { transactionId } },
  });
}
