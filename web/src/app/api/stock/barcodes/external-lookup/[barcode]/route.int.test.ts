// Owner WP: P3-06
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const dataPath = mkdtempSync(path.join(tmpdir(), "grocy-lookup-route-"));
mkdirSync(path.join(dataPath, "plugins"));
afterAll(() => rmSync(dataPath, { recursive: true, force: true }));

// A user plugin: `none` → nothing found, `boom` → a plain JS Error, else a valid product.
writeFileSync(
  path.join(dataPath, "plugins", "RouteTest.mjs"),
  `export default { name: "Route test", lookup(barcode) {
    if (barcode === "none") return null;
    if (barcode === "boom") throw new Error("boom from plugin");
    return { name: "Looked up " + barcode, location_id: 4, qu_id_purchase: 2, qu_id_stock: 2,
      __qu_factor_purchase_to_stock: 1, __barcode: barcode };
  } };\n`,
);

const fx = setupFixtureDatabase("edge");

/** Acts with `permissions` (default: all) and the given lookup plugin. */
const as = (plugin = "RouteTest", permissions: string[] = Object.values(PERMISSION)) => {
  const ctx = fx.context({
    permissions: permissions as never,
    settings: { STOCK_BARCODE_LOOKUP_PLUGIN: plugin },
  });
  auth.ctx = { ...ctx, config: { ...ctx.config, dataPath } };
};

const { GET } = await import("./route");

const lookup = async (barcode: string, query = "") =>
  read(
    await GET(
      apiRequest("GET", `/stock/barcodes/external-lookup/${encodeURIComponent(barcode)}${query}`),
      routeContext({ barcode }),
    ),
  );

const productCount = (name: string) => createRepository(fx.context()).count("products", { name });

describe("GET /api/stock/barcodes/external-lookup/{barcode}", () => {
  it("returns the plugin output without adding a product", async () => {
    as();
    expect(await lookup("4001")).toEqual({
      status: 200,
      body: {
        name: "Looked up 4001",
        location_id: 4,
        qu_id_purchase: 2,
        qu_id_stock: 2,
        __qu_factor_purchase_to_stock: 1,
        __barcode: "4001",
      },
    });
    expect(await productCount("Looked up 4001")).toBe(0);
  });

  it("adds the product with add=true and returns its id", async () => {
    as();
    const res = await lookup("4002", "?add=true");
    expect(res.status).toBe(200);
    const body = res.body as { id: number; name: string };
    expect(body.name).toBe("Looked up 4002");
    expect(typeof body.id).toBe("number");
    const repo = createRepository(fx.context());
    expect(await repo.count("products", { id: body.id, name: "Looked up 4002" })).toBe(1);
    expect(await repo.count("product_barcodes", { product_id: body.id, barcode: "4002" })).toBe(1);
  });

  it("does not add for add=1 (legacy compares the string query value with int 1)", async () => {
    as();
    const res = await lookup("4003", "?add=1");
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty("id");
    expect(await productCount("Looked up 4003")).toBe(0);
  });

  it("answers null when nothing is found", async () => {
    as();
    expect(await lookup("none")).toEqual({ status: 200, body: null });
  });

  it("answers 400 when the product already exists", async () => {
    as();
    await lookup("4004", "?add=true");
    expect(await lookup("4004", "?add=true")).toEqual({
      status: 400,
      body: { error_message: 'Product "Looked up 4004" already exists' },
    });
  });

  it("answers 400 with the plugin's error message", async () => {
    as("DemoBarcodeLookupPlugin");
    expect(await lookup("error")).toEqual({
      status: 400,
      body: { error_message: "This is the error message from the plugin..." },
    });
    as();
    expect(await lookup("boom")).toEqual({
      status: 400,
      body: { error_message: "boom from plugin" },
    });
  });

  it("answers 400 when the configured plugin does not exist", async () => {
    as("NoSuchPlugin");
    const res = await lookup("4005");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error_message");
  });

  it("needs MASTER_DATA_EDIT", async () => {
    as("RouteTest", ["STOCK"]);
    expect(await lookup("4006")).toEqual({
      status: 403,
      body: { error_message: "Permission missing: MASTER_DATA_EDIT" },
    });
  });
});
