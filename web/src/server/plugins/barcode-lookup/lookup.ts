// Owner WP: P2-17
import "server-only";

import { GrocyError } from "@/server/contracts";

import { isPhpEmpty, isPhpNumeric, phpLooseEquals } from "./php";
import type { BarcodeLookupContext, BarcodeLookupPlugin, BarcodeLookupResult } from "./types";

/**
 * Any failure of an external barcode lookup: a missing or invalid plugin, invalid plugin output, an
 * error thrown by the plugin (its message kept) or an existing product. Legacy throws `\Exception`
 * for all of these and the API answers 400 with the message (`StockApiController::ExternalBarcodeLookup`).
 */
export class BarcodeLookupError extends GrocyError {}

/** Properties every non-null plugin output must have (helpers/BaseBarcodeLookupPlugin.php:41-48). */
export const REQUIRED_OUTPUT_PROPERTIES = [
  "name",
  "location_id",
  "qu_id_purchase",
  "qu_id_stock",
  "__qu_factor_purchase_to_stock",
  "__barcode",
] as const;

/** Virtual properties that are not product columns. */
export const VIRTUAL_OUTPUT_PROPERTIES = [
  "__barcode",
  "__qu_factor_purchase_to_stock",
  "__image_url",
] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** PHP string interpolation of a scalar (`"$x"`). */
function phpString(value: unknown): string {
  if (value === null || value === undefined || value === false) return "";
  if (value === true) return "1";
  return typeof value === "object" ? "Array" : String(value as string | number);
}

/**
 * Port of `BaseBarcodeLookupPlugin::Lookup`: runs the plugin and validates its output (plain
 * object, required properties, location and quantity unit ids among the active ones, a non-empty
 * numeric factor). `null` when the plugin found nothing. Errors keep the legacy messages; an error
 * thrown by the plugin is rethrown as {@link BarcodeLookupError} with the plugin's message.
 */
export async function lookupWithPlugin(
  plugin: BarcodeLookupPlugin,
  barcode: string,
  context: BarcodeLookupContext,
): Promise<BarcodeLookupResult | null> {
  let output: unknown;
  try {
    output = await plugin.lookup(barcode, context);
  } catch (error) {
    if (error instanceof GrocyError) throw error;
    throw new BarcodeLookupError(error instanceof Error ? error.message : String(error), {
      cause: error,
    });
  }

  if (output === null || output === undefined) return null;

  // helpers/BaseBarcodeLookupPlugin.php:30-38 (a PHP list is an "indexed array")
  if (!isPlainObject(output)) {
    throw new BarcodeLookupError("Plugin output must be an associative array");
  }

  for (const prop of REQUIRED_OUTPUT_PROPERTIES) {
    if (!Object.hasOwn(output, prop)) {
      // helpers/BaseBarcodeLookupPlugin.php:54
      throw new BarcodeLookupError(`Plugin output does not provide needed property ${prop}`);
    }
  }

  const locationId = output.location_id;
  if (!context.locations.some((l) => phpLooseEquals(l.id, locationId))) {
    throw new BarcodeLookupError(
      `Provided location_id (${phpString(locationId)}) is not a valid location id`,
    );
  }

  const quIdPurchase = output.qu_id_purchase;
  if (!context.quantityUnits.some((qu) => phpLooseEquals(qu.id, quIdPurchase))) {
    throw new BarcodeLookupError(
      `Provided qu_id_purchase (${phpString(quIdPurchase)}) is not a valid quantity unit id`,
    );
  }

  const quIdStock = output.qu_id_stock;
  if (!context.quantityUnits.some((qu) => phpLooseEquals(qu.id, quIdStock))) {
    throw new BarcodeLookupError(
      `Provided qu_id_stock (${phpString(quIdStock)}) is not a valid quantity unit id`,
    );
  }

  const quFactor = output.__qu_factor_purchase_to_stock;
  if (isPhpEmpty(quFactor) || !isPhpNumeric(quFactor)) {
    throw new BarcodeLookupError("Provided __qu_factor_purchase_to_stock is empty or not a number");
  }

  return output as BarcodeLookupResult;
}

/**
 * The preset location (user setting `product_presets_location_id`) or else the first active
 * location; same for `product_presets_qu_id` and quantity units. Shared by the built-in plugins
 * (plugins/DemoBarcodeLookupPlugin.php:80-92).
 */
export function presetLocationAndQu(context: BarcodeLookupContext): {
  locationId: unknown;
  quId: unknown;
} {
  const presetLocation = context.userSettings.product_presets_location_id ?? null;
  const presetQu = context.userSettings.product_presets_qu_id ?? null;
  return {
    locationId: phpLooseEquals(presetLocation, -1)
      ? (context.locations[0]?.id ?? null)
      : presetLocation,
    quId: phpLooseEquals(presetQu, -1) ? (context.quantityUnits[0]?.id ?? null) : presetQu,
  };
}
