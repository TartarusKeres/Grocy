// Owner WP: P4-04
/** API calls of the product picker (legacy `Grocy.Api.*` calls in productpicker.js and the stock pages). */
import { api } from "@/client/api";
import type { components, paths } from "@/generated/openapi";

type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];
export type ProductDetails = components["schemas"]["ProductDetailsResponse"];

async function count(
  entity: "product_barcodes_view" | "products",
  condition: string,
): Promise<number> {
  const { data } = await api.GET("/objects/{entity}", {
    params: { path: { entity }, query: { "query[]": [condition] } },
  });
  return Array.isArray(data) ? data.length : 0;
}

/**
 * Whether the text is a known barcode or product name although it matched no offered product
 * (the picker lists only in-stock products on some pages). Legacy queries
 * `product_barcodes_view?query[]=barcode=…` and `products?query[]=name=…`.
 */
export async function existsAsProductOrBarcode(input: string): Promise<boolean> {
  if ((await count("product_barcodes_view", `barcode=${input}`)) > 0) return true;
  return (await count("products", `name=${input}`)) > 0;
}

/** Legacy `Grocy.Api.Get('stock/products/<id>')`. */
export async function fetchProductDetails(productId: number): Promise<ProductDetails> {
  const { data } = await api.GET("/stock/products/{productId}", {
    params: { path: { productId } },
  });
  return data as ProductDetails;
}

/** Fields the host form may add to a barcode added through the add-barcode workflow. */
export interface PendingBarcodeExtras {
  shopping_location_id?: number | null;
  qu_id?: number | null;
  amount?: number | null;
  note?: string | null;
}

/**
 * Adds `barcode` to `productId` (legacy `Grocy.Api.Post('objects/product_barcodes', …)` after a
 * submit in the `InplaceAddBarcodeToExistingProduct` flow). Returns the new row id.
 */
export async function addBarcodeToProduct(
  productId: number,
  barcode: string,
  extras: PendingBarcodeExtras = {},
): Promise<number> {
  const { data } = await api.POST("/objects/{entity}", {
    params: { path: { entity: "product_barcodes" } },
    body: { ...extras, barcode, product_id: productId } as unknown as ObjectBody,
  });
  return Number((data as { created_object_id?: unknown } | undefined)?.created_object_id);
}
