// Owner WP: P4-10
import { api } from "@/client/api";
import type { ExternalBarcodeLookup } from "@/components/grocy/product-picker";

/**
 * Legacy `Grocy.Api.Get('stock/barcodes/external-lookup/<barcode>?add=true')` from the picker's
 * "E" workflow: creates the product found by the plugin and answers its id, or null when the
 * plugin found nothing. API errors throw (`GrocyApiError`, the picker shows them).
 */
export async function lookupAndAddBarcode(barcode: string): Promise<{ id: number } | null> {
  const { data } = await api.GET("/stock/barcodes/external-lookup/{barcode}", {
    params: { path: { barcode }, query: { add: true } },
  });
  const id = (data as { id?: unknown } | null | undefined)?.id;
  return id === undefined || id === null ? null : { id: Number(id) };
}

/** The external lookup for the product picker, or null without a configured plugin (`''`). */
export function externalBarcodeLookup(
  pluginName: string | null | undefined,
): ExternalBarcodeLookup | null {
  return pluginName ? { name: pluginName, lookup: lookupAndAddBarcode } : null;
}
