// Owner WP: P2-17
import "server-only";

import { DEFAULT_USER_SETTINGS } from "@/server/config";
import { TABLE_SCHEMA, type InsertValues, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import {
  BarcodeLookupError,
  VIRTUAL_OUTPUT_PROPERTIES,
  loadBarcodeLookupPlugin,
  lookupWithPlugin,
  phpLooseEquals,
  type BarcodeLookupContext,
  type BarcodeLookupResult,
} from "@/server/plugins/barcode-lookup";
import { getUserSettings } from "@/server/services/users";

import { downloadProductPicture } from "./picture";

/** Options for tests: the `fetch` used by the plugin and the picture download. */
export interface ExternalBarcodeLookupOptions {
  readonly fetch?: typeof fetch;
}

/** The plugin's view of the data (legacy constructor arguments of the plugin). */
async function buildLookupContext(
  ctx: RequestContext,
  fetchFn: typeof fetch,
): Promise<BarcodeLookupContext> {
  const repo = createRepository(ctx);
  return {
    locations: await repo.find("locations", { active: 1 }),
    quantityUnits: await repo.find("quantity_units", { active: 1 }),
    userSettings: ctx.user ? await getUserSettings(ctx, ctx.user.id) : DEFAULT_USER_SETTINGS,
    fetch: fetchFn,
  };
}

/**
 * Port of `StockService::GetExternalBarcodeLookupPluginName`: the configured plugin's display name.
 * Throws {@link BarcodeLookupError} when none is configured or found (the stock pages show `''`
 * then, `StockController::__construct`).
 */
export async function getExternalBarcodeLookupPluginName(ctx: RequestContext): Promise<string> {
  return (await loadBarcodeLookupPlugin(ctx)).name;
}

const PRODUCT_COLUMNS = new Set(TABLE_SCHEMA.products.map((c) => c.name));

/**
 * Port of `StockService::ExternalBarcodeLookup`: looks `barcode` up with the configured plugin and
 * returns its validated output, or `null` when nothing was found. With `addFoundProduct`, creates
 * the product (picture downloaded first, like legacy), its barcode and, when the purchase and stock
 * units differ, the product-specific conversion, in one transaction, and adds the new `id` to the
 * output. Errors are {@link BarcodeLookupError}s with the legacy messages, or a repository
 * `ConstraintError` from the product/barcode hooks.
 */
export async function externalBarcodeLookup(
  ctx: RequestContext,
  barcode: string,
  addFoundProduct: boolean,
  options: ExternalBarcodeLookupOptions = {},
): Promise<BarcodeLookupResult | null> {
  const fetchFn = options.fetch ?? globalThis.fetch;
  const plugin = await loadBarcodeLookupPlugin(ctx);
  const output = await lookupWithPlugin(plugin, barcode, await buildLookupContext(ctx, fetchFn));
  if (output === null || !addFoundProduct) return output;
  // Deviation (decision fix-011-nameless-lookup): legacy inserts a product named '' when the plugin
  // answers an empty name (Open Food Facts often does). Treat it as "nothing found" instead.
  if (output.name === null || output.name === undefined || String(output.name).trim() === "") {
    return null;
  }

  // services/StockService.php:647 (`name = :1`: case-sensitive, inactive products included)
  if (
    output.name !== null &&
    (await createRepository(ctx).count("products", { name: output.name as string })) > 0
  ) {
    throw new BarcodeLookupError(`Product "${String(output.name as string)}" already exists`);
  }

  const productData: Record<string, unknown> = { ...output };
  for (const prop of VIRTUAL_OUTPUT_PROPERTIES) delete productData[prop];
  for (const column of Object.keys(productData)) {
    if (!PRODUCT_COLUMNS.has(column)) {
      // What SQLite answers for an unknown column in legacy `createRow()`
      throw new BarcodeLookupError(`table products has no column named ${column}`);
    }
  }

  const pictureFileName = await downloadProductPicture(
    ctx,
    output.__image_url,
    output.__barcode,
    fetchFn,
  );
  if (pictureFileName !== null) productData.picture_file_name = pictureFileName;

  const productId = await withTransaction(async () => {
    const repo = createRepository(ctx);
    const id = await repo.insert("products", productData as InsertValues<"products">);
    await repo.insert("product_barcodes", {
      product_id: id,
      barcode: output.__barcode as string,
    });
    if (!phpLooseEquals(output.qu_id_stock, output.qu_id_purchase)) {
      await repo.insert("quantity_unit_conversions", {
        product_id: id,
        from_qu_id: output.qu_id_purchase as number,
        to_qu_id: output.qu_id_stock as number,
        factor: output.__qu_factor_purchase_to_stock as number,
      });
    }
    return id;
  });

  return { ...output, id: productId };
}
