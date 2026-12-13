// Owner WP: P2-17
import "server-only";

export type { BarcodeLookupContext, BarcodeLookupPlugin, BarcodeLookupResult } from "./types";
export {
  BarcodeLookupError,
  REQUIRED_OUTPUT_PROPERTIES,
  VIRTUAL_OUTPUT_PROPERTIES,
  lookupWithPlugin,
  presetLocationAndQu,
} from "./lookup";
export { demoBarcodeLookupPlugin } from "./demo";
export {
  OPEN_FOOD_FACTS_USER_AGENT,
  openFoodFactsBarcodeLookupPlugin,
  openFoodFactsProductUrl,
} from "./open-food-facts";
export { BUILT_IN_BARCODE_LOOKUP_PLUGINS, loadBarcodeLookupPlugin, userPluginPath } from "./loader";
export { isPhpEmpty, isPhpNumeric, phpLooseEquals } from "./php";
