// Owner WP: P2-17
import "server-only";

import { randomBytes } from "node:crypto";

import { BarcodeLookupError, presetLocationAndQu } from "./lookup";
import type { BarcodeLookupPlugin } from "./types";

/**
 * Port of plugins/DemoBarcodeLookupPlugin.php. `nothing` finds nothing, `error` throws, anything
 * else returns a product named `LookedUpProduct_<8 hex chars>` at the preset (or first) location
 * and quantity unit. Also the commented example for user plugins (see `README.md`).
 */
export const demoBarcodeLookupPlugin: BarcodeLookupPlugin = {
  name: "Demo",
  lookup(barcode, context) {
    if (barcode === "nothing") {
      // Demonstration when nothing is found
      return null;
    }
    if (barcode === "error") {
      // Demonstration when an error occurred
      throw new BarcodeLookupError("This is the error message from the plugin...");
    }
    const { locationId, quId } = presetLocationAndQu(context);
    return {
      name: `LookedUpProduct_${randomBytes(4).toString("hex")}`,
      location_id: locationId,
      qu_id_purchase: quId,
      qu_id_stock: quId,
      __qu_factor_purchase_to_stock: 1,
      __barcode: barcode,
    };
  },
};
