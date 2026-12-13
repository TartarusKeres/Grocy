// Owner WP: P2-17
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { DEFAULT_USER_SETTINGS } from "@/server/config";
import type { TableRow } from "@/server/contracts";
import { createTestRequestContext } from "@/server/contracts/testing";

import {
  BarcodeLookupError,
  OPEN_FOOD_FACTS_USER_AGENT,
  demoBarcodeLookupPlugin,
  loadBarcodeLookupPlugin,
  lookupWithPlugin,
  openFoodFactsBarcodeLookupPlugin,
  phpLooseEquals,
  type BarcodeLookupContext,
  type BarcodeLookupPlugin,
} from ".";
import { recordedExchange, replayFetch } from "./testing";

const location = (id: number, name: string) => ({ id, name }) as TableRow<"locations">;
const qu = (id: number, name: string) => ({ id, name }) as TableRow<"quantity_units">;

function lookupContext(overrides: Partial<BarcodeLookupContext> = {}): BarcodeLookupContext {
  return {
    locations: [location(2, "Fridge"), location(3, "Freezer")],
    quantityUnits: [qu(2, "Piece"), qu(3, "Pack")],
    userSettings: DEFAULT_USER_SETTINGS,
    fetch: replayFetch([]),
    ...overrides,
  };
}

const pluginReturning = (output: unknown): BarcodeLookupPlugin => ({
  name: "Test",
  lookup: () => output,
});

const valid = {
  name: "X",
  location_id: 2,
  qu_id_purchase: 2,
  qu_id_stock: 3,
  __qu_factor_purchase_to_stock: 6,
  __barcode: "123",
};

describe("lookupWithPlugin (BaseBarcodeLookupPlugin::Lookup)", () => {
  it("passes null and undefined through", async () => {
    await expect(lookupWithPlugin(pluginReturning(null), "1", lookupContext())).resolves.toBeNull();
    await expect(
      lookupWithPlugin(pluginReturning(undefined), "1", lookupContext()),
    ).resolves.toBeNull();
  });

  it("returns valid output unchanged", async () => {
    const out = { ...valid, location_id: "3", note: "kept" };
    await expect(lookupWithPlugin(pluginReturning(out), "1", lookupContext())).resolves.toBe(out);
  });

  it.each([["text"], [[1, 2]], [42], [new Map()]])("rejects non-object output %j", async (out) => {
    await expect(lookupWithPlugin(pluginReturning(out), "1", lookupContext())).rejects.toThrow(
      new BarcodeLookupError("Plugin output must be an associative array"),
    );
  });

  it.each([
    "name",
    "location_id",
    "qu_id_purchase",
    "qu_id_stock",
    "__qu_factor_purchase_to_stock",
    "__barcode",
  ])("requires %s", async (prop) => {
    const out: Record<string, unknown> = { ...valid };
    delete out[prop];
    await expect(lookupWithPlugin(pluginReturning(out), "1", lookupContext())).rejects.toThrow(
      `Plugin output does not provide needed property ${prop}`,
    );
  });

  it("checks ids against the active locations and quantity units", async () => {
    const run = (out: object) =>
      lookupWithPlugin(pluginReturning({ ...valid, ...out }), "1", lookupContext());
    await expect(run({ location_id: 9 })).rejects.toThrow(
      "Provided location_id (9) is not a valid location id",
    );
    await expect(run({ location_id: null })).rejects.toThrow(
      "Provided location_id () is not a valid location id",
    );
    await expect(run({ qu_id_purchase: 1 })).rejects.toThrow(
      "Provided qu_id_purchase (1) is not a valid quantity unit id",
    );
    await expect(run({ qu_id_stock: "x" })).rejects.toThrow(
      "Provided qu_id_stock (x) is not a valid quantity unit id",
    );
  });

  it.each([[0], ["0"], [""], [null], ["abc"], [false]])("rejects factor %j", async (factor) => {
    await expect(
      lookupWithPlugin(
        pluginReturning({ ...valid, __qu_factor_purchase_to_stock: factor }),
        "1",
        lookupContext(),
      ),
    ).rejects.toThrow("Provided __qu_factor_purchase_to_stock is empty or not a number");
  });

  it("accepts numeric string factors", async () => {
    const out = { ...valid, __qu_factor_purchase_to_stock: " 2.5" };
    await expect(lookupWithPlugin(pluginReturning(out), "1", lookupContext())).resolves.toBe(out);
  });

  it("reports errors thrown by the plugin with their message", async () => {
    const plugin: BarcodeLookupPlugin = {
      name: "Broken",
      lookup: () => Promise.reject(new Error("boom")),
    };
    await expect(lookupWithPlugin(plugin, "1", lookupContext())).rejects.toThrow(
      new BarcodeLookupError("boom"),
    );
  });
});

describe("phpLooseEquals", () => {
  it.each([
    [2, "2", true],
    [2, "2.0", true],
    [-1, "-1", true],
    [null, "", true],
    [null, 0, true],
    [null, "0", false],
    [2, "x", false],
    ["abc", "abc", true],
  ])("%j == %j is %j", (a, b, expected) => {
    expect(phpLooseEquals(a, b)).toBe(expected);
  });
});

describe("Demo plugin", () => {
  it("finds nothing for 'nothing' and throws for 'error'", async () => {
    await expect(
      lookupWithPlugin(demoBarcodeLookupPlugin, "nothing", lookupContext()),
    ).resolves.toBeNull();
    await expect(
      lookupWithPlugin(demoBarcodeLookupPlugin, "error", lookupContext()),
    ).rejects.toThrow("This is the error message from the plugin...");
  });

  it("uses the first location and unit, or the user presets", async () => {
    const out = await lookupWithPlugin(demoBarcodeLookupPlugin, "4711", lookupContext());
    expect(out).toEqual({
      name: expect.stringMatching(/^LookedUpProduct_[0-9a-f]{8}$/) as unknown,
      location_id: 2,
      qu_id_purchase: 2,
      qu_id_stock: 2,
      __qu_factor_purchase_to_stock: 1,
      __barcode: "4711",
    });
    const preset = await lookupWithPlugin(
      demoBarcodeLookupPlugin,
      "4711",
      lookupContext({
        userSettings: {
          ...DEFAULT_USER_SETTINGS,
          product_presets_location_id: "3",
          product_presets_qu_id: "3",
        },
      }),
    );
    expect(preset).toMatchObject({ location_id: "3", qu_id_purchase: "3", qu_id_stock: "3" });
  });
});

describe("Open Food Facts plugin (recorded HTTP)", () => {
  const fetchFn = replayFetch(
    [
      "off-found-localized",
      "off-found-empty-name",
      "off-found-non-english",
      "off-not-found",
      "off-invalid-code",
    ].map(recordedExchange),
  );
  const run = (barcode: string) =>
    lookupWithPlugin(openFoodFactsBarcodeLookupPlugin, barcode, lookupContext({ fetch: fetchFn }));

  it("prefers the English name and passes the image URL", async () => {
    await expect(run("3017624010701")).resolves.toEqual({
      name: "Nutella",
      location_id: 2,
      qu_id_purchase: 2,
      qu_id_stock: 2,
      __qu_factor_purchase_to_stock: 1,
      __barcode: "3017624010701",
      __image_url:
        "https://images.openfoodfacts.org/images/products/301/762/401/0701/front_en.100.400.jpg",
    });
    expect(fetchFn.calls.at(-1)?.headers.get("user-agent")).toBe(OPEN_FOOD_FACTS_USER_AGENT);
  });

  it("falls back to product_name and keeps an empty one", async () => {
    await expect(run("9999999999994")).resolves.toMatchObject({
      name: "Light & Free SKYR A BOIRE",
    });
    await expect(run("4000000000006")).resolves.toMatchObject({ name: "" });
  });

  it("strips non-digits from the barcode in the URL but returns the original", async () => {
    await expect(run("3017-6240 10701")).resolves.toMatchObject({ __barcode: "3017-6240 10701" });
  });

  it("returns null on 404 and on status != 1", async () => {
    await expect(run("2345678901289")).resolves.toBeNull();
    await expect(run("0000000000017")).resolves.toBeNull();
  });

  it("reports network errors", async () => {
    await expect(run("1")).rejects.toThrow(BarcodeLookupError);
  });
});

describe("loadBarcodeLookupPlugin (StockService::LoadExternalBarcodeLookupPlugin)", () => {
  const dataPath = mkdtempSync(path.join(tmpdir(), "grocy-plugins-"));
  mkdirSync(path.join(dataPath, "plugins"));
  afterAll(() => rmSync(dataPath, { recursive: true, force: true }));

  const ctxFor = (name: string) => {
    const ctx = createTestRequestContext({ settings: { STOCK_BARCODE_LOOKUP_PLUGIN: name } });
    return { ...ctx, config: { ...ctx.config, dataPath } };
  };

  it("loads the built-ins by their legacy names", async () => {
    await expect(loadBarcodeLookupPlugin(ctxFor("OpenFoodFactsBarcodeLookupPlugin"))).resolves.toBe(
      openFoodFactsBarcodeLookupPlugin,
    );
    await expect(loadBarcodeLookupPlugin(ctxFor("DemoBarcodeLookupPlugin"))).resolves.toBe(
      demoBarcodeLookupPlugin,
    );
  });

  it("fails without a plugin name and for unknown ones", async () => {
    await expect(loadBarcodeLookupPlugin(ctxFor(""))).rejects.toThrow(
      "No barcode lookup plugin defined",
    );
    await expect(loadBarcodeLookupPlugin(ctxFor("Nope"))).rejects.toThrow(
      "Plugin Nope was not found",
    );
    await expect(loadBarcodeLookupPlugin(ctxFor("../x"))).rejects.toThrow(
      "Plugin ../x was not found",
    );
  });

  it("prefers a user ES module plugin over a built-in", async () => {
    writeFileSync(
      path.join(dataPath, "plugins", "DemoBarcodeLookupPlugin.mjs"),
      'export default { name: "Mine", lookup: (barcode) => barcode === "x" ? null : { name: barcode } };\n',
    );
    const plugin = await loadBarcodeLookupPlugin(ctxFor("DemoBarcodeLookupPlugin"));
    expect(plugin.name).toBe("Mine");
    expect(await plugin.lookup("x", lookupContext())).toBeNull();
  });

  it("accepts a named `plugin` export and rejects other shapes", async () => {
    writeFileSync(
      path.join(dataPath, "plugins", "Named.mjs"),
      'export const plugin = { name: "Named", lookup: () => null };\n',
    );
    writeFileSync(path.join(dataPath, "plugins", "Bad.mjs"), "export default 42;\n");
    await expect(loadBarcodeLookupPlugin(ctxFor("Named"))).resolves.toMatchObject({
      name: "Named",
    });
    await expect(loadBarcodeLookupPlugin(ctxFor("Bad"))).rejects.toThrow(
      "Plugin Bad must export a default object with a name (string) and a lookup function",
    );
  });
});
