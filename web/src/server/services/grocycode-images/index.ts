// Owner WP: P2-19b
import "server-only";

import { crc32, deflateSync } from "node:zlib";

// Default import: the ESM build's named `raw` export is the BWIPP "raw" symbology, not ToRaw.
import bwipjs from "bwip-js/node";

import { stockEntryGrocycode } from "@/lib/grocycode";
import { clock } from "@/server/clock";
import { NotFoundError, ValidationError, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

/** `GROCYCODE_TYPE` values (config-dist.php): `2D` = DataMatrix, anything else = Code128. */
export type GrocycodeImageType = "1D" | "2D";

/** Default `size` of the legacy factories: DatamatrixFactory 100 px square, BarcodeFactory 30 px high. */
export const DEFAULT_SIZE = { "2D": 100, "1D": 30 } as const;

/** Upper bound for `size` (legacy had none); keeps a request from allocating a huge image. */
export const MAX_SIZE = 2000;

/** The image type for a `GROCYCODE_TYPE` setting value (legacy: `GROCY_GROCYCODE_TYPE == '2D'`). */
export function grocycodeImageType(setting: string): GrocycodeImageType {
  return setting === "2D" ? "2D" : "1D";
}

/**
 * Parses the `size` query parameter: null when absent or empty (legacy `setAttribute` ignores
 * null), else a whole number of pixels from 1 to {@link MAX_SIZE}.
 */
export function parseSize(raw: string | null): number | null {
  if (raw === null || raw.trim() === "") return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 1 || value > MAX_SIZE) {
    throw new ValidationError(`Invalid size (must be a number from 1 to ${MAX_SIZE})`);
  }
  return Math.floor(value);
}

/** An 8-bit greyscale image: 0 = black, 255 = white. */
interface GreyImage {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
}

function blankImage(width: number, height: number): GreyImage {
  return { width, height, pixels: new Uint8Array(width * height).fill(255) };
}

function fillRect(img: GreyImage, x: number, y: number, w: number, h: number): void {
  for (let row = y; row < y + h; row++) {
    img.pixels.fill(0, row * img.width + x, row * img.width + x + w);
  }
}

/**
 * Port of `DatamatrixFactory::getDatamatrixPngData` (interficieis/php-barcode): a `size`×`size`
 * white square, margin `round(size × 1 %)` inside a 1 px border allowance, modules of
 * `floor(area / columns)` px, symbol centred.
 */
function renderDatamatrix(code: string, size: number): GreyImage {
  const [symbol] = bwipjs.raw({ bcid: "datamatrix", text: code }) as {
    pixs: number[];
    pixx: number;
    pixy: number;
  }[];
  if (!symbol) throw new Error("bwip-js returned no DataMatrix symbol");
  const frame = size - 2;
  const margin = Math.round(size * 0.01);
  const area = frame - margin * 2;
  const modulePx = Math.floor(area / symbol.pixx);
  if (modulePx < 1) {
    // Legacy failed with a GD error (HTTP 500) when the symbol does not fit.
    throw new ValidationError(`The size ${size} is too small for this grocycode`);
  }
  const pos = margin + Math.floor((area - symbol.pixx * modulePx) / 2);
  const img = blankImage(size, size);
  for (let y = 0; y < symbol.pixy; y++) {
    for (let x = 0; x < symbol.pixx; x++) {
      if (symbol.pixs[y * symbol.pixx + x]) {
        fillRect(img, pos + x * modulePx, pos + y * modulePx, modulePx, modulePx);
      }
    }
  }
  return img;
}

/**
 * Port of `BarcodeFactory::getBarcodePngData` for type C128: 1 px per module, bars over the full
 * `height`, no quiet zone, no text.
 */
function renderCode128(code: string, height: number): GreyImage {
  const [symbol] = bwipjs.raw({ bcid: "code128", text: code }) as { sbs: number[] }[];
  if (!symbol) throw new Error("bwip-js returned no Code128 symbol");
  const width = symbol.sbs.reduce((sum, w) => sum + w, 0);
  const img = blankImage(width, height);
  let x = 0;
  symbol.sbs.forEach((w, i) => {
    if (i % 2 === 0) fillRect(img, x, 0, w, height); // sbs alternates bar, space, bar, …
    x += w;
  });
  return img;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** Encodes an 8-bit greyscale PNG (no filter). */
export function encodeGreyPng(img: GreyImage): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.width, 0);
  ihdr.writeUInt32BE(img.height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // colour type: greyscale
  const raw = Buffer.alloc((img.width + 1) * img.height);
  for (let y = 0; y < img.height; y++) {
    raw[y * (img.width + 1)] = 0; // filter: none
    raw.set(img.pixels.subarray(y * img.width, (y + 1) * img.width), y * (img.width + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}

/** Renders `code` as a PNG: DataMatrix for `2D`, Code128 for `1D`; `size` = side or bar height. */
export function renderGrocycodePng(
  code: string,
  type: GrocycodeImageType,
  size: number | null = null,
): Buffer {
  const px = size ?? DEFAULT_SIZE[type];
  return encodeGreyPng(type === "2D" ? renderDatamatrix(code, px) : renderCode128(code, px));
}

/** RFC 7231 date, legacy `gmdate('D, d M Y H:i:s') . ' GMT'`. */
function httpDate(date: Date): string {
  return date.toUTCString();
}

/**
 * Port of `GrocycodeTrait::ServeGrocycodeImage`: the PNG of `code` in the configured
 * `GROCYCODE_TYPE`, `?size=` as above, `?download=` (PHP-truthy) as an attachment `Grocycode.png`.
 * Invalid sizes answer 400 as plain text.
 */
export function serveGrocycodeImage(ctx: RequestContext, code: string, url: URL): Response {
  const type = grocycodeImageType(ctx.config.settings.GROCYCODE_TYPE);
  let png: Buffer;
  try {
    png = renderGrocycodePng(code, type, parseSize(url.searchParams.get("size")));
  } catch (error) {
    if (error instanceof ValidationError) return new Response(error.message, { status: 400 });
    throw error;
  }
  const download = url.searchParams.get("download");
  const isDownload = download !== null && download !== "" && download !== "0";
  const headers = new Headers({
    "Content-Type": isDownload ? "application/octet-stream" : "image/png",
    "Content-Length": String(png.length),
    "Cache-Control": "no-cache",
    "Last-Modified": httpDate(clock.now()),
  });
  if (isDownload) headers.set("Content-Disposition", "attachment; filename=Grocycode.png");
  return new Response(new Uint8Array(png), { status: 200, headers });
}

/**
 * The grocycode of stock entry `entryId` (`stock.id`): `grcy:p:<product_id>:<stock_id>` (legacy
 * `StockEntryGrocycodeImage`). Throws `NotFoundError` for an unknown entry (legacy rendered a
 * code with empty values; decision `p2-19b-grocycode-images`).
 */
export async function getStockEntryGrocycode(
  ctx: RequestContext,
  entryId: string,
): Promise<string> {
  const id = Number(entryId);
  const entry = Number.isInteger(id) ? await createRepository(ctx).findOne("stock", { id }) : null;
  if (!entry) throw new NotFoundError("Stock entry does not exist");
  return stockEntryGrocycode({ product_id: entry.product_id, stock_id: entry.stock_id });
}

/** Data of the printable stock entry label (legacy `StockEntryGrocycodeLabel`). */
export interface StockEntryLabel {
  readonly entry_id: number;
  readonly product_name: string;
  readonly best_before_date: string | null;
}

/**
 * Port of `StockController::StockEntryGrocycodeLabel`: the stock entry and its product's name.
 * Throws `NotFoundError` for an unknown entry (legacy crashed on the null row).
 */
export async function getStockEntryLabel(
  ctx: RequestContext,
  entryId: string,
): Promise<StockEntryLabel> {
  const id = Number(entryId);
  const repository = createRepository(ctx);
  const entry = Number.isInteger(id) ? await repository.findOne("stock", { id }) : null;
  if (!entry) throw new NotFoundError("Stock entry does not exist");
  const product = await repository.findOne("products", { id: entry.product_id });
  return {
    entry_id: entry.id,
    product_name: product?.name ?? "",
    best_before_date: entry.best_before_date,
  };
}
