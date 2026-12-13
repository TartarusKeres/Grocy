// Owner WP: P2-17
import "server-only";

import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { RequestContext } from "@/server/contracts";
import { createLogger } from "@/server/log";

import { demoBarcodeLookupPlugin } from "./demo";
import { BarcodeLookupError } from "./lookup";
import { openFoodFactsBarcodeLookupPlugin } from "./open-food-facts";
import type { BarcodeLookupPlugin } from "./types";

const logger = createLogger("barcode-lookup");

/** Built-in plugins under their legacy `STOCK_BARCODE_LOOKUP_PLUGIN` names (legacy `plugins/`). */
export const BUILT_IN_BARCODE_LOOKUP_PLUGINS: Readonly<Record<string, BarcodeLookupPlugin>> = {
  OpenFoodFactsBarcodeLookupPlugin: openFoodFactsBarcodeLookupPlugin,
  DemoBarcodeLookupPlugin: demoBarcodeLookupPlugin,
};

/** A plugin name is a file name without extension: no path separators or dots. */
const PLUGIN_NAME_PATTERN = /^[A-Za-z0-9_-]+$/;

/** `<GROCY_DATAPATH>/plugins/<name>.mjs`: where user plugins live. */
export function userPluginPath(dataPath: string, name: string): string {
  return path.join(dataPath, "plugins", `${name}.mjs`);
}

function isPlugin(value: unknown): value is BarcodeLookupPlugin {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<BarcodeLookupPlugin>;
  return typeof candidate.name === "string" && typeof candidate.lookup === "function";
}

/** Imports a user plugin module: its default export, else its `plugin` export. */
async function importUserPlugin(file: string, name: string): Promise<BarcodeLookupPlugin> {
  // Not bundled: the file is loaded from the data directory at runtime.
  const imported = (await import(/* webpackIgnore: true */ pathToFileURL(file).href)) as {
    default?: unknown;
    plugin?: unknown;
  };
  const plugin = isPlugin(imported.default) ? imported.default : imported.plugin;
  if (!isPlugin(plugin)) {
    throw new BarcodeLookupError(
      `Plugin ${name} must export a default object with a name (string) and a lookup function`,
    );
  }
  return plugin;
}

/**
 * Port of `StockService::LoadExternalBarcodeLookupPlugin`: the plugin named by
 * `STOCK_BARCODE_LOOKUP_PLUGIN`. A user plugin `<GROCY_DATAPATH>/plugins/<name>.mjs` takes
 * precedence over a built-in of the same name (like legacy `data/plugins/<name>.php`).
 * Legacy PHP plugins cannot run: a `.php` file alone is reported as not found (and logged).
 */
export async function loadBarcodeLookupPlugin(ctx: RequestContext): Promise<BarcodeLookupPlugin> {
  const name = ctx.config.settings.STOCK_BARCODE_LOOKUP_PLUGIN;
  if (typeof name !== "string" || name === "") {
    // services/StockService.php:1898
    throw new BarcodeLookupError("No barcode lookup plugin defined");
  }

  if (PLUGIN_NAME_PATTERN.test(name)) {
    const file = userPluginPath(ctx.config.dataPath, name);
    if (existsSync(file)) return importUserPlugin(file, name);

    const builtIn = Object.hasOwn(BUILT_IN_BARCODE_LOOKUP_PLUGINS, name)
      ? BUILT_IN_BARCODE_LOOKUP_PLUGINS[name]
      : undefined;
    if (builtIn) return builtIn;

    if (existsSync(path.join(ctx.config.dataPath, "plugins", `${name}.php`))) {
      logger.warn(
        { plugin: name },
        "Legacy PHP barcode lookup plugin found; port it to an ES module (<name>.mjs)",
      );
    }
  }

  // services/StockService.php:1916
  throw new BarcodeLookupError(`Plugin ${name} was not found`);
}
