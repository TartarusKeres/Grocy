// Owner WP: P5-05
/**
 * Writes of the products list and the barcode form through the typed `/api` client (P1-11): the
 * legacy `Grocy.Api.*` calls of `products.js` and `productbarcodeform.js`.
 */
import { api } from "@/client/api";
import type { paths } from "@/generated/openapi";

type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];

/** `DELETE objects/products/{id}`. */
export async function deleteProduct(id: number): Promise<void> {
  await api.DELETE("/objects/{entity}/{objectId}", {
    params: { path: { entity: "products", objectId: id } },
  });
}

/** `POST stock/products/{id}/copy`; returns the new product's id. */
export async function copyProduct(id: number): Promise<number> {
  const { data } = await api.POST("/stock/products/{productId}/copy", {
    params: { path: { productId: id } },
  });
  return Number((data as { created_object_id?: unknown } | undefined)?.created_object_id);
}

/** `POST stock/products/{keep}/merge/{remove}`. */
export async function mergeProducts(keep: number, remove: number): Promise<void> {
  await api.POST("/stock/products/{productIdToKeep}/merge/{productIdToRemove}", {
    params: { path: { productIdToKeep: keep, productIdToRemove: remove } },
  });
}

/** `POST objects/product_barcodes` (create) or `PUT objects/product_barcodes/{id}`. */
export async function saveBarcode(id: number | null, body: Record<string, unknown>): Promise<void> {
  if (id === null) {
    await api.POST("/objects/{entity}", {
      params: { path: { entity: "product_barcodes" } },
      body: body as unknown as ObjectBody,
    });
    return;
  }
  await api.PUT("/objects/{entity}/{objectId}", {
    params: { path: { entity: "product_barcodes", objectId: id } },
    body: body as unknown as ObjectBody,
  });
}
