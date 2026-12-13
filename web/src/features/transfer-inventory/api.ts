// Owner WP: P5-10
"use client";

/** API calls of the transfer and inventory pages (legacy `Grocy.Api.*` calls in their view JS). */
import { useQuery } from "@tanstack/react-query";

import { api, queryKeys } from "@/client/api";
import type { paths } from "@/generated/openapi";

import type { StockEntryRow, StockLocationRow } from "./logic";

type TransferBody =
  paths["/stock/products/{productId}/transfer"]["post"]["requestBody"]["content"]["application/json"];
type InventoryBody =
  paths["/stock/products/{productId}/inventory"]["post"]["requestBody"]["content"]["application/json"];

/** The first stock_log row of a booking response (legacy `bookingResponse[0]`). */
interface BookingRow {
  transaction_id?: string;
}

function transactionIdOf(data: unknown): string {
  const rows = (Array.isArray(data) ? data : []) as BookingRow[];
  return String(rows[0]?.transaction_id ?? "");
}

/** `POST stock/products/{id}/transfer`; answers the transaction id (for Undo). */
export async function transferProduct(
  productId: number,
  body: {
    amount: number;
    location_id_from: number;
    location_id_to: number;
    stock_entry_id?: string;
  },
): Promise<string> {
  const { data } = await api.POST("/stock/products/{productId}/transfer", {
    params: { path: { productId } },
    body: body as TransferBody,
  });
  return transactionIdOf(data);
}

/** Values posted by the inventory page (legacy sends `""` for empty fields). */
export interface InventoryPost {
  new_amount: number;
  best_before_date: string;
  note: string;
  price: string | number;
  shopping_location_id?: number | null;
  location_id?: number | null;
  purchased_date?: string;
}

/** `POST stock/products/{id}/inventory`; answers the transaction id (for Undo). */
export async function inventoryProduct(productId: number, body: InventoryPost): Promise<string> {
  const { data } = await api.POST("/stock/products/{productId}/inventory", {
    params: { path: { productId } },
    body: body as unknown as InventoryBody,
  });
  return transactionIdOf(data);
}

/** `POST stock/transactions/{id}/undo` (legacy `UndoStockTransaction`). */
export async function undoTransaction(transactionId: string): Promise<void> {
  await api.POST("/stock/transactions/{transactionId}/undo", {
    params: { path: { transactionId } },
  });
}

/** `GET stock/products/{id}/locations` of the selected product. */
export function useStockLocations(productId: number | null) {
  return useQuery({
    queryKey: queryKeys.stock("products", productId, "locations"),
    queryFn: async () => {
      const { data } = await api.GET("/stock/products/{productId}/locations", {
        params: { path: { productId: productId as number } },
      });
      return (data ?? []) as unknown as StockLocationRow[];
    },
    enabled: productId !== null,
  });
}

/** `GET stock/products/{id}/entries` of the selected product. */
export function useStockEntries(productId: number | null) {
  return useQuery({
    queryKey: queryKeys.stock("products", productId, "entries"),
    queryFn: async () => {
      const { data } = await api.GET("/stock/products/{productId}/entries", {
        params: { path: { productId: productId as number } },
      });
      return (data ?? []) as unknown as StockEntryRow[];
    },
    enabled: productId !== null,
  });
}

/** The columns of a `product_barcodes_view` row the pages prefill from. */
export interface BarcodePrefill {
  amount: number | null;
  qu_id: number | null;
  note: string | null;
}

/** `GET objects/product_barcodes_view?query[]=barcode=<code>`: the first row, or null. */
export async function fetchBarcodePrefill(barcode: string): Promise<BarcodePrefill | null> {
  const { data } = await api.GET("/objects/{entity}", {
    params: {
      path: { entity: "product_barcodes_view" },
      query: { "query[]": [`barcode=${barcode}`] },
    },
  });
  const row = (Array.isArray(data) ? data[0] : undefined) as Record<string, unknown> | undefined;
  if (!row) return null;
  const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
  return {
    amount: num(row.amount),
    qu_id: num(row.qu_id),
    note: row.note === null || row.note === undefined ? null : String(row.note),
  };
}
