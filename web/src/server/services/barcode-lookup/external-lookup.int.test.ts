// Owner WP: P2-17
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { BarcodeLookupError } from "@/server/plugins/barcode-lookup";
import { recordedExchange, replayFetch } from "@/server/plugins/barcode-lookup/testing";

import { expectTriggerParity, setupFixtureDatabase } from "../../../../tests/helpers";
import { legacyWithoutCascade } from "../products/testing";

import { externalBarcodeLookup, getExternalBarcodeLookupPluginName } from ".";

const dataPath = mkdtempSync(path.join(tmpdir(), "grocy-lookup-"));
mkdirSync(path.join(dataPath, "plugins"));
afterAll(() => rmSync(dataPath, { recursive: true, force: true }));

/** A user plugin returning `output` (JSON) for every barcode but `none`. */
function writePlugin(name: string, output: object): void {
  writeFileSync(
    path.join(dataPath, "plugins", `${name}.mjs`),
    `export default { name: ${JSON.stringify(name)}, lookup: (barcode) => barcode === "none" ? null : { ...${JSON.stringify(output)}, __barcode: barcode } };\n`,
  );
}

const withPlugin = (ctx: RequestContext): RequestContext => ({
  ...ctx,
  config: { ...ctx.config, dataPath },
});

const TINY_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

writePlugin("PackOfSix", {
  name: "Looked up six-pack",
  location_id: 4,
  qu_id_purchase: 3,
  qu_id_stock: 2,
  __qu_factor_purchase_to_stock: 6,
});
writePlugin("Dozen", {
  name: "Looked up dozen",
  location_id: 4,
  qu_id_purchase: 13,
  qu_id_stock: 2,
  __qu_factor_purchase_to_stock: 12,
});
writePlugin("SameUnit", {
  name: "Looked up single",
  location_id: "2",
  qu_id_purchase: "2",
  qu_id_stock: 2,
  __qu_factor_purchase_to_stock: 1,
  __image_url: `data:image/png;base64,${TINY_PNG}`,
  description: "From a plugin",
});
writePlugin("Existing", {
  name: "Milk",
  location_id: 2,
  qu_id_purchase: 2,
  qu_id_stock: 2,
  __qu_factor_purchase_to_stock: 1,
});
writePlugin("UnknownColumn", {
  name: "Odd",
  location_id: 2,
  qu_id_purchase: 2,
  qu_id_stock: 2,
  __qu_factor_purchase_to_stock: 1,
  colour: "red",
});

for (const [plugin, name] of [
  ["EmptyName", ""],
  ["BlankName", "  "],
  ["NullName", null],
] as const) {
  writePlugin(plugin, {
    name,
    location_id: 2,
    qu_id_purchase: 2,
    qu_id_stock: 2,
    __qu_factor_purchase_to_stock: 1,
  });
}

describe("externalBarcodeLookup (StockService::ExternalBarcodeLookup)", () => {
  const fx = setupFixtureDatabase("edge");
  const ctxFor = (plugin: string) =>
    withPlugin(fx.context({ settings: { STOCK_BARCODE_LOOKUP_PLUGIN: plugin } }));

  it("creates product, barcode and conversion like legacy", async () => {
    await expectTriggerParity(
      "edge",
      legacyWithoutCascade(
        [
          "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock) VALUES ('Looked up dozen', 4, 13, 2);",
          "INSERT INTO product_barcodes (product_id, barcode) VALUES ((SELECT id FROM products WHERE name = 'Looked up dozen'), '4711');",
          "INSERT INTO quantity_unit_conversions (product_id, from_qu_id, to_qu_id, factor) VALUES ((SELECT id FROM products WHERE name = 'Looked up dozen'), 13, 2, 12);",
        ].join("\n"),
      ),
      async (_repo, ctx) => {
        const out = await externalBarcodeLookup(ctx, "4711", true);
        expect(out).toMatchObject({ name: "Looked up dozen", __barcode: "4711" });
        expect(typeof out?.id).toBe("number");
      },
      ["products", "product_barcodes", "quantity_unit_conversions"],
      {
        context: (seeded) =>
          withPlugin(seeded.context({ settings: { STOCK_BARCODE_LOOKUP_PLUGIN: "Dozen" } })),
      },
    );
  });

  it("fails atomically when the product hooks already created the conversion", async () => {
    // Pack -> Piece has no default conversion: the product INSERT hooks add a factor-1 one, so
    // the plugin's conversion is a duplicate (legacy: same error, product and barcode left behind).
    const ctx = ctxFor("PackOfSix");
    const before = await createRepository(ctx).count("products");
    await expect(externalBarcodeLookup(ctx, "4711", true)).rejects.toThrow(
      "QU conversion already exists",
    );
    expect(await createRepository(ctx).count("products")).toBe(before);
    expect(await createRepository(ctx).count("product_barcodes", { barcode: "4711" })).toBe(0);
  });

  it("only looks up without add, and returns null when nothing is found", async () => {
    const ctx = ctxFor("PackOfSix");
    const before = await createRepository(ctx).count("products");
    await expect(externalBarcodeLookup(ctx, "4711", false)).resolves.toEqual({
      name: "Looked up six-pack",
      location_id: 4,
      qu_id_purchase: 3,
      qu_id_stock: 2,
      __qu_factor_purchase_to_stock: 6,
      __barcode: "4711",
    });
    await expect(externalBarcodeLookup(ctx, "none", true)).resolves.toBeNull();
    expect(await createRepository(ctx).count("products")).toBe(before);
  });

  it("treats a result without a name as nothing found when adding (FIX-011)", async () => {
    for (const plugin of ["EmptyName", "BlankName", "NullName"]) {
      const ctx = ctxFor(plugin);
      const before = await createRepository(ctx).count("products");
      await expect(externalBarcodeLookup(ctx, "nameless", true)).resolves.toBeNull();
      expect(await createRepository(ctx).count("products")).toBe(before);
      expect(await createRepository(ctx).count("product_barcodes", { barcode: "nameless" })).toBe(
        0,
      );
      // A plain lookup still answers the plugin's output.
      await expect(externalBarcodeLookup(ctx, "nameless", false)).resolves.toMatchObject({
        __barcode: "nameless",
      });
    }
  });

  it("stores a data URI picture, extra columns and no conversion for equal units", async () => {
    const ctx = ctxFor("SameUnit");
    const out = await externalBarcodeLookup(ctx, "pic-1", true);
    const repo = createRepository(ctx);
    const product = await repo.findById("products", out!.id as number);
    expect(product).toMatchObject({
      name: "Looked up single",
      description: "From a plugin",
      location_id: 2,
      picture_file_name: "pic-1.png",
    });
    const file = path.join(dataPath, "storage", "productpictures", "pic-1.png");
    expect(readFileSync(file).equals(Buffer.from(TINY_PNG, "base64"))).toBe(true);
    expect(await repo.find("product_barcodes", { product_id: product!.id })).toMatchObject([
      { barcode: "pic-1" },
    ]);
    expect(
      await repo.count("quantity_unit_conversions", {
        product_id: product!.id,
        factor: { $ne: 1 },
      }),
    ).toBe(0);
    await fx.reseed();
  });

  it("skips pictures whose file name is not valid", async () => {
    const ctx = ctxFor("SameUnit");
    const out = await externalBarcodeLookup(ctx, "../escape", true);
    const product = await createRepository(ctx).findById("products", out!.id as number);
    expect(product?.picture_file_name ?? null).toBeNull();
    expect(existsSync(path.join(dataPath, "storage", "escape.png"))).toBe(false);
    await fx.reseed();
  });

  it("refuses an existing product name and unknown columns", async () => {
    await expect(externalBarcodeLookup(ctxFor("Existing"), "1", true)).rejects.toThrow(
      new BarcodeLookupError('Product "Milk" already exists'),
    );
    await expect(externalBarcodeLookup(ctxFor("UnknownColumn"), "1", true)).rejects.toThrow(
      "table products has no column named colour",
    );
  });

  it("adds an Open Food Facts product with its downloaded picture (recorded HTTP)", async () => {
    const image = {
      request: {
        method: "GET",
        url: "https://images.openfoodfacts.org/images/products/301/762/401/0701/front_en.100.400.jpg",
      },
      response: {
        status: 200,
        headers: { "content-type": "image/jpeg" },
        body: TINY_PNG,
        bodyBase64: true,
      },
    };
    const fetchFn = replayFetch([recordedExchange("off-found-localized"), image]);
    const ctx = ctxFor("OpenFoodFactsBarcodeLookupPlugin");
    const out = await externalBarcodeLookup(ctx, "3017624010701", true, { fetch: fetchFn });
    expect(out).toMatchObject({ name: "Nutella", location_id: 2, qu_id_stock: 2 });
    const product = await createRepository(ctx).findById("products", out!.id as number);
    expect(product?.picture_file_name).toBe("3017624010701.jpg");
    expect(fetchFn.calls[1]?.headers.get("user-agent")).toMatch(
      /^Grocy\/\S+ \(https:\/\/grocy\.info\)$/,
    );
    await fx.reseed();
  });

  it("ignores a failed picture download", async () => {
    const failing = recordedExchange("off-found-localized");
    const missingImage = {
      request: {
        method: "GET",
        url: "https://images.openfoodfacts.org/images/products/301/762/401/0701/front_en.100.400.jpg",
      },
      response: { status: 404, headers: { "content-type": "text/html" }, body: "Not found" },
    };
    const fetchFn = replayFetch([failing, missingImage]);
    const ctx = ctxFor("OpenFoodFactsBarcodeLookupPlugin");
    const out = await externalBarcodeLookup(ctx, "3017624010701", true, { fetch: fetchFn });
    const product = await createRepository(ctx).findById("products", out!.id as number);
    expect(product?.picture_file_name ?? null).toBeNull();
    await fx.reseed();
  });

  it("names the configured plugin", async () => {
    await expect(
      getExternalBarcodeLookupPluginName(ctxFor("OpenFoodFactsBarcodeLookupPlugin")),
    ).resolves.toBe("Open Food Facts");
    await expect(getExternalBarcodeLookupPluginName(ctxFor("Missing"))).rejects.toThrow(
      "Plugin Missing was not found",
    );
  });
});
