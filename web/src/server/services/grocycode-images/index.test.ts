import {
  BinaryBitmap,
  Code128Reader,
  DataMatrixReader,
  HybridBinarizer,
  RGBLuminanceSource,
} from "@zxing/library";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  choreGrocycode,
  productGrocycode,
  recipeGrocycode,
  stockEntryGrocycode,
} from "@/lib/grocycode";
import { createTestRequestContext } from "@/server/contracts/testing";

import { parseSize, renderGrocycodePng, serveGrocycodeImage } from "./index";

async function decode(png: Buffer, type: "1D" | "2D"): Promise<string> {
  // Add a quiet zone: legacy (and this port) draws the symbol without one.
  const { data, info } = await sharp(png)
    .extend({ top: 20, bottom: 20, left: 20, right: 20, background: "#ffffff" })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const source = new RGBLuminanceSource(new Uint8ClampedArray(data), info.width, info.height);
  const reader = type === "2D" ? new DataMatrixReader() : new Code128Reader();
  return reader.decode(new BinaryBitmap(new HybridBinarizer(source))).getText();
}

async function dimensions(png: Buffer): Promise<[number, number]> {
  const meta = await sharp(png).metadata();
  return [meta.width, meta.height];
}

const CODES = [
  productGrocycode(1),
  stockEntryGrocycode({ product_id: 12, stock_id: "5fe4bbae3a5c9" }),
  recipeGrocycode(3),
  choreGrocycode(42),
];

describe("renderGrocycodePng", () => {
  it.each(CODES)("DataMatrix of %s decodes to the payload", async (code) => {
    const png = renderGrocycodePng(code, "2D", 200);
    expect(await decode(png, "2D")).toBe(code);
  });

  it.each(CODES)("Code128 of %s decodes to the payload", async (code) => {
    const png = renderGrocycodePng(code, "1D", 60);
    expect(await decode(png, "1D")).toBe(code);
  });

  it("2D is a size×size square, default 100 (legacy DatamatrixFactory)", async () => {
    expect(await dimensions(renderGrocycodePng("grcy:p:1", "2D"))).toEqual([100, 100]);
    expect(await dimensions(renderGrocycodePng("grcy:p:1", "2D", 60))).toEqual([60, 60]);
    expect(await decode(renderGrocycodePng("grcy:p:1", "2D", 60), "2D")).toBe("grcy:p:1");
  });

  it("1D is 1 px per module, size = bar height, default 30 (legacy BarcodeFactory)", async () => {
    // grcy:p:1 = start + 8 symbols + check (11 modules each) + stop (13) = 123 modules.
    expect(await dimensions(renderGrocycodePng("grcy:p:1", "1D"))).toEqual([123, 30]);
    expect(await dimensions(renderGrocycodePng("grcy:p:1", "1D", 100))).toEqual([123, 100]);
  });

  it("rejects a 2D size too small for the symbol", () => {
    expect(() => renderGrocycodePng("grcy:p:1", "2D", 5)).toThrow(/too small/);
  });
});

describe("parseSize", () => {
  it("treats absent and empty as default", () => {
    expect(parseSize(null)).toBeNull();
    expect(parseSize("")).toBeNull();
  });

  it("accepts whole pixel counts and floors fractions", () => {
    expect(parseSize("60")).toBe(60);
    expect(parseSize("60.7")).toBe(60);
  });

  it.each(["abc", "0", "-5", "2001", "Infinity"])("rejects %s", (raw) => {
    expect(() => parseSize(raw)).toThrow(/Invalid size/);
  });
});

describe("serveGrocycodeImage", () => {
  const url = (query: string) => new URL(`http://localhost/product/1/grocycode${query}`);

  it("serves image/png with no-cache headers", async () => {
    const res = serveGrocycodeImage(createTestRequestContext(), "grcy:p:1", url("?size=60"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Cache-Control")).toBe("no-cache");
    expect(res.headers.get("Content-Disposition")).toBeNull();
    const png = Buffer.from(await res.arrayBuffer());
    expect(res.headers.get("Content-Length")).toBe(String(png.length));
    expect(await dimensions(png)).toEqual([60, 60]);
  });

  it("serves an attachment with ?download=true", () => {
    const res = serveGrocycodeImage(createTestRequestContext(), "grcy:p:1", url("?download=true"));
    expect(res.headers.get("Content-Type")).toBe("application/octet-stream");
    expect(res.headers.get("Content-Disposition")).toBe("attachment; filename=Grocycode.png");
  });

  it("treats ?download=0 as no download (PHP truthiness)", () => {
    const res = serveGrocycodeImage(createTestRequestContext(), "grcy:p:1", url("?download=0"));
    expect(res.headers.get("Content-Type")).toBe("image/png");
  });

  it("uses Code128 when GROCYCODE_TYPE is 1D", async () => {
    const ctx = createTestRequestContext({ settings: { GROCYCODE_TYPE: "1D" } });
    const res = serveGrocycodeImage(ctx, "grcy:p:1", url(""));
    const png = Buffer.from(await res.arrayBuffer());
    expect(await dimensions(png)).toEqual([123, 30]);
    expect(await decode(png, "1D")).toBe("grcy:p:1");
  });

  it("answers 400 for an invalid size", async () => {
    const res = serveGrocycodeImage(createTestRequestContext(), "grcy:p:1", url("?size=abc"));
    expect(res.status).toBe(400);
    expect(await res.text()).toMatch(/Invalid size/);
  });
});
