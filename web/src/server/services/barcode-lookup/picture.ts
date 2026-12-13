// Owner WP: P2-17
import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { RequestContext } from "@/server/contracts";
import { createLogger } from "@/server/log";
import { getInstalledVersion } from "@/server/services/system/info";

const logger = createLogger("barcode-lookup");

/** Legacy `IsValidFileName` (helpers/extensions.php:213). */
function isValidFileName(fileName: string): boolean {
  return /^[^/?*;:{}\\]+\.[^/?*;:{}\\]+$/.test(fileName);
}

/** PHP `pathinfo(parse_url($url, PHP_URL_PATH), PATHINFO_EXTENSION)`. */
function urlPathExtension(url: string): string {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return "";
  }
  const base = pathname.split("/").pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot === -1 ? "" : base.slice(dot + 1);
}

/** Legacy Content-Type fallback: `image/svg+xml` → `svg` (parameters dropped). */
function contentTypeExtension(contentType: string | null): string {
  if (!contentType) return "";
  const subtype = contentType.split(";")[0]!.split("/")[1] ?? "";
  return subtype.split("+")[0]!.trim();
}

/**
 * The image behind a plugin's `__image_url` (an http(s) URL or a base64 `data:image/...` URI) with
 * its file extension, or `null` when there is none. HTTP errors and non-2xx statuses yield `null`
 * (legacy Guzzle throws and the caller ignores it).
 */
async function fetchImage(
  imageUrl: string,
  fetchFn: typeof fetch,
): Promise<{ data: Buffer; extension: string } | null> {
  if (/^https?:\/\//.test(imageUrl)) {
    const { Version } = await getInstalledVersion();
    const response = await fetchFn(imageUrl, {
      headers: { "User-Agent": `Grocy/${Version} (https://grocy.info)` },
    });
    if (!response.ok) return null;
    let extension = urlPathExtension(imageUrl);
    // Fallback to Content-Type header if file extension is missing
    if (extension === "") extension = contentTypeExtension(response.headers.get("content-type"));
    return { data: Buffer.from(await response.arrayBuffer()), extension };
  }

  const match = /data:image\/(\w+?);base64,([A-Za-z0-9+/]*={0,2})$/.exec(imageUrl);
  if (match) return { data: Buffer.from(match[2]!, "base64"), extension: match[1]! };
  return null;
}

/**
 * The picture part of `StockService::ExternalBarcodeLookup` (services/StockService.php:657-698):
 * downloads `__image_url` into `<GROCY_DATAPATH>/storage/productpictures/<__barcode>.<ext>` and
 * returns the file name for `picture_file_name`, or `null`. Every failure is ignored, like legacy.
 * Unlike legacy, a file name that `IsValidFileName` rejects (a barcode with `/` or `\`) is not
 * written (decision `p2-17-picture-file-name`).
 */
export async function downloadProductPicture(
  ctx: RequestContext,
  imageUrl: unknown,
  barcode: unknown,
  fetchFn: typeof fetch,
): Promise<string | null> {
  if (typeof imageUrl !== "string" || imageUrl === "" || imageUrl === "0") return null;
  try {
    const image = await fetchImage(imageUrl, fetchFn);
    if (!image || image.extension === "" || image.data.length === 0) return null;

    const fileName = `${String(barcode as string)}.${image.extension}`;
    if (!isValidFileName(fileName) || fileName.startsWith("..")) return null;

    const folder = path.join(ctx.config.dataPath, "storage", "productpictures");
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, fileName), image.data);
    return fileName;
  } catch (error) {
    logger.warn({ err: error }, "Downloading the looked up product picture failed");
    return null;
  }
}
