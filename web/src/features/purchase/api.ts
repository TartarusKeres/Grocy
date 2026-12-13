// Owner WP: P5-08
/** API calls of the purchase page (legacy `Grocy.Api.*` calls in purchase.js). */
import { api } from "@/client/api";
import type { paths } from "@/generated/openapi";

type AddBody =
  paths["/stock/products/{productId}/add"]["post"]["requestBody"]["content"]["application/json"];
type ObjectPutBody =
  paths["/objects/{entity}/{objectId}"]["put"]["requestBody"]["content"]["application/json"];

export interface PurchaseBody {
  amount: number;
  price: number;
  best_before_date: string | null;
  purchased_date?: string;
  shopping_location_id?: number | null;
  location_id?: number | null;
  note: string;
}

interface StockLogRow {
  transaction_id?: string | null;
}

/** `POST stock/products/<id>/add`; answers the transaction id of the booking. */
export async function addProductToStock(productId: number, body: PurchaseBody): Promise<string> {
  const { data } = await api.POST("/stock/products/{productId}/add", {
    params: { path: { productId } },
    body: body as unknown as AddBody,
  });
  const rows = (data ?? []) as unknown as StockLogRow[];
  return String(rows[0]?.transaction_id ?? "");
}

/** `POST stock/transactions/<id>/undo`. */
export async function undoTransaction(transactionId: string): Promise<void> {
  await api.POST("/stock/transactions/{transactionId}/undo", {
    params: { path: { transactionId } },
    body: {} as never,
  });
}

export interface BarcodeDefaults {
  id: number;
  amount: number | null;
  qu_id: number | null;
  shopping_location_id: number | null;
  last_price: number | null;
  note: string | null;
}

const numOrNull = (value: unknown): number | null =>
  value === null || value === undefined || value === "" ? null : Number(value);

/** `GET objects/product_barcodes_view?query[]=barcode=<code>`: the first match, or null. */
export async function fetchBarcodeDefaults(barcode: string): Promise<BarcodeDefaults | null> {
  const { data } = await api.GET("/objects/{entity}", {
    params: {
      path: { entity: "product_barcodes_view" },
      query: { "query[]": [`barcode=${barcode}`] },
    },
  });
  const row = (Array.isArray(data) ? data[0] : undefined) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: Number(row.id),
    amount: numOrNull(row.amount),
    qu_id: numOrNull(row.qu_id),
    shopping_location_id: numOrNull(row.shopping_location_id),
    last_price: numOrNull(row.last_price),
    note: row.note === null || row.note === undefined ? null : String(row.note),
  };
}

/** `PUT objects/product_barcodes/<id>` with the entered price (legacy ignores errors). */
export async function updateBarcodeLastPrice(
  barcodeId: number,
  price: number | null,
): Promise<void> {
  await api
    .PUT("/objects/{entity}/{objectId}", {
      params: { path: { entity: "product_barcodes", objectId: barcodeId } },
      body: { last_price: price ?? "" } as unknown as ObjectPutBody,
    })
    .catch(() => undefined);
}

/** `DELETE objects/shopping_list/<id>` (legacy AfterItemAdded on the shopping list page). */
export async function deleteShoppingListItem(itemId: number): Promise<void> {
  await api.DELETE("/objects/{entity}/{objectId}", {
    params: { path: { entity: "shopping_list", objectId: itemId } },
  });
}
