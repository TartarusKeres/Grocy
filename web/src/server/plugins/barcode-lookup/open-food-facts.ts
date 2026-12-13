// Owner WP: P2-17
import "server-only";

import { presetLocationAndQu } from "./lookup";
import type { BarcodeLookupPlugin } from "./types";

/** The legacy User-Agent of the plugin (generic: no instance data). */
export const OPEN_FOOD_FACTS_USER_AGENT =
  "GrocyOpenFoodFactsBarcodeLookupPlugin/1.0 (https://grocy.info)";

/** English only (ADR-011): the legacy `product_name_<GROCY_LOCALE[0..2]>` field. */
const LOCALIZED_NAME_FIELD = "product_name_en";

interface OpenFoodFactsResponse {
  status?: unknown;
  product?: Record<string, unknown> | null;
}

/** The OpenFoodFacts v2 product URL for a barcode (non-digits removed). */
export function openFoodFactsProductUrl(barcode: string): string {
  return `https://world.openfoodfacts.org/api/v2/product/${barcode.replace(/[^0-9]/g, "")}?fields=product_name,image_url,${LOCALIZED_NAME_FIELD}`;
}

/**
 * Port of plugins/OpenFoodFactsBarcodeLookupPlugin.php. One GET to the OpenFoodFacts v2 API;
 * `null` on 404, an unparsable body or `status != 1`. Network errors propagate (legacy Guzzle
 * throws on connection errors; HTTP error statuses do not throw, `http_errors => false`).
 */
export const openFoodFactsBarcodeLookupPlugin: BarcodeLookupPlugin = {
  name: "Open Food Facts",
  async lookup(barcode, context) {
    const response = await context.fetch(openFoodFactsProductUrl(barcode), {
      headers: { "User-Agent": OPEN_FOOD_FACTS_USER_AGENT },
    });

    let data: OpenFoodFactsResponse | null = null;
    try {
      data = (await response.json()) as OpenFoodFactsResponse | null;
    } catch {
      data = null;
    }

    // PHP `$data->status != 1` (loose: "1" and 1 both count as found)
    if (response.status === 404 || data === null || Number(data.status) !== 1) {
      // Nothing found for the given barcode
      return null;
    }

    const product = data.product ?? {};
    const nonEmpty = (value: unknown) =>
      value !== undefined && value !== null && value !== "" && value !== "0" && value !== 0;

    const imageUrl = nonEmpty(product.image_url) ? product.image_url : "";
    const { locationId, quId } = presetLocationAndQu(context);

    // Use the localized product name, if provided
    let name: unknown = product.product_name ?? null;
    if (nonEmpty(product[LOCALIZED_NAME_FIELD])) name = product[LOCALIZED_NAME_FIELD];

    return {
      name,
      location_id: locationId,
      qu_id_purchase: quId,
      qu_id_stock: quId,
      __qu_factor_purchase_to_stock: 1,
      __barcode: barcode,
      __image_url: imageUrl,
    };
  },
};
