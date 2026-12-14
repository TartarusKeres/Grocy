// Owner WP: P2-18
import "server-only";

import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, open, readdir, rename, rm, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

import sharp, { type Metadata, type Sharp } from "sharp";

import { isFileGroup, isValidFileName, type FileGroup } from "@/lib/files";
import { GrocyError, HttpError, ValidationError, type RequestContext } from "@/server/contracts";
import { createLogger } from "@/server/log";

const logger = createLogger("files");

/** `FilesService::FILE_SERVE_TYPE_PICTURE`. */
export const FILE_SERVE_TYPE_PICTURE = "picture";

/**
 * `<GROCY_DATAPATH>/storage` (`FilesService::__construct`). ADR-011 dropped demo mode, so there is
 * no per-locale suffix.
 */
export function storagePath(ctx: Pick<RequestContext, "config">): string {
  return path.join(ctx.config.dataPath, "storage");
}

/** Legacy `Invalid file group` check of `FilesApiController`. */
export function requireFileGroup(group: string): FileGroup {
  // Legacy: controllers/Api/FilesApiController.php:16
  if (!isFileGroup(group)) throw new ValidationError("Invalid file group");
  return group;
}

/**
 * Port of `FilesApiController::CheckFileName`: the base64 path segment decoded (PHP
 * `base64_decode`, non-strict: characters outside the alphabet are skipped) and checked with
 * `IsValidFileName`. Names are UTF-8.
 */
export function decodeFileName(encoded: string): string {
  const name = Buffer.from(encoded.replace(/[^A-Za-z0-9+/]/g, ""), "base64").toString("utf8");
  // Legacy: controllers/Api/FilesApiController.php:138
  if (!isValidFileName(name)) throw new ValidationError("Invalid filename");
  return name;
}

/**
 * Port of `FilesService::GetFilePath`: `<storage>/<group>/<fileName>`, creating the group folder.
 * The name must pass `IsValidFileName` (no separators), so the path never leaves the group folder;
 * checked again here.
 */
export async function getFilePath(
  ctx: Pick<RequestContext, "config">,
  group: FileGroup,
  fileName: string,
): Promise<string> {
  const folder = path.join(storagePath(ctx), group);
  const filePath = path.join(folder, fileName);
  if (!isValidFileName(fileName) || path.dirname(filePath) !== folder) {
    throw new ValidationError("Invalid filename");
  }
  await mkdir(folder, { recursive: true });
  return filePath;
}

async function exists(filePath: string): Promise<boolean> {
  try {
    return (await stat(filePath)).isFile();
  } catch {
    return false;
  }
}

/**
 * Port of `FilesApiController::UploadFile`: writes the raw request body to a new file. An existing
 * file is never overwritten (`fopen(..., 'xb')`).
 */
export async function saveFile(
  ctx: Pick<RequestContext, "config">,
  group: FileGroup,
  fileName: string,
  body: ReadableStream<Uint8Array> | null,
): Promise<void> {
  const filePath = await getFilePath(ctx, group, fileName);
  let handle;
  try {
    handle = await open(filePath, "wx");
  } catch {
    // Legacy: controllers/Api/FilesApiController.php:103
    throw new GrocyError(`Error while creating file ${fileName}`);
  }
  try {
    const out = createWriteStream("", { fd: handle.fd, autoClose: false });
    const source = body
      ? Readable.fromWeb(body as unknown as WebReadableStream<Uint8Array>)
      : Readable.from([]);
    await pipeline(source, out);
  } catch (error) {
    await handle.close().catch(() => undefined);
    await unlink(filePath).catch(() => undefined);
    logger.warn({ err: error }, "Writing an uploaded file failed");
    // Legacy: controllers/Api/FilesApiController.php:112
    throw new GrocyError(`Error while writing file ${fileName}`);
  }
  await handle.close();
}

/** PHP `pathinfo(PATHINFO_FILENAME)` / `PATHINFO_EXTENSION` of a base name. */
function splitName(fileName: string): { base: string; extension: string } {
  const dot = fileName.lastIndexOf(".");
  return dot === -1
    ? { base: fileName, extension: "" }
    : { base: fileName.slice(0, dot), extension: fileName.slice(dot + 1) };
}

async function isImage(filePath: string): Promise<boolean> {
  try {
    const meta = await sharp(filePath).metadata();
    return meta.width > 0 && meta.height > 0;
  } catch {
    return false;
  }
}

/**
 * Port of `FilesService::DeleteFile`: removes the file and, for images, every
 * `<name without extension>__downscaledto*` file of the group (legacy prefix match, so a cached copy
 * of `a.png` also goes when `a.jpg` is deleted). A missing file is no error.
 */
export async function deleteFile(
  ctx: Pick<RequestContext, "config">,
  group: FileGroup,
  fileName: string,
): Promise<void> {
  const filePath = await getFilePath(ctx, group, fileName);
  if (!(await exists(filePath))) return;
  if (await isImage(filePath)) {
    const prefix = `${splitName(fileName).base}__downscaledto`;
    const folder = path.dirname(filePath);
    for (const file of await readdir(folder)) {
      if (file.startsWith(prefix)) await rm(path.join(folder, file), { force: true });
    }
  }
  await unlink(filePath);
}

/** PHP `is_numeric` (PHP 8: leading and trailing whitespace allowed). */
function isNumeric(value: string): boolean {
  return /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/.test(value);
}

/**
 * A `best_fit_*` query value as legacy takes it (`!empty()` and `is_numeric`), or `null`. Values
 * below 1 are ignored too (legacy crashed with a 500; decision `p2-18-downscale-bounds`).
 */
export function bestFitParam(value: string | null): string | null {
  if (value === null || value === "" || value === "0" || !isNumeric(value)) return null;
  return Number(value) >= 1 ? value : null;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * Target size of `gumlet/php-image-resize` (`resizeToBestFit`, `resizeToHeight`, `resizeToWidth`,
 * `resize` without enlarging) as `FilesService::DownscaleImage` calls it. Legacy called
 * `resizeToBestFit(null, h)` for a height-only bound and crashed; here it resizes to the height
 * (decision `p2-18-downscale-bounds`). PHP's int conversion of a fractional size truncates.
 */
export function downscaledSize(
  source: Size,
  maxHeight: number | null,
  maxWidth: number | null,
): Size {
  const { width: sw, height: sh } = source;
  const resize = (width: number, height: number): Size =>
    width > sw || height > sh ? source : { width: Math.trunc(width), height: Math.trunc(height) };

  if (maxHeight !== null && maxWidth !== null) {
    if (sw <= maxWidth && sh <= maxHeight) return source;
    const ratio = sh / sw;
    let width = maxWidth;
    let height = Math.round(width * ratio);
    if (height > maxHeight) {
      height = maxHeight;
      width = Math.round(height / ratio);
    }
    return resize(width, height);
  }
  if (maxHeight !== null) return resize(Math.round(sw * (maxHeight / sh)), maxHeight);
  if (maxWidth !== null) return resize(maxWidth, Math.round(sh * (maxWidth / sw)));
  return source;
}

/** Encoder settings of gumlet's `save()` (jpg/webp quality 85, png compression 6). */
function encode(image: Sharp, format: string): Sharp {
  switch (format) {
    case "jpeg":
      return image.jpeg({ quality: 85, progressive: true });
    case "png":
      return image.png({ compressionLevel: 6 });
    case "webp":
      return image.webp({ quality: 85 });
    case "gif":
      return image.gif();
    case "avif":
    case "heif":
      return image.avif({ quality: 85 });
    default:
      throw new Error(`Unsupported output format ${format}`);
  }
}

/**
 * Port of `FilesService::DownscaleImage`: the path of the cached copy
 * `<name>__downscaledto<height|auto>x<width|auto>.<ext>` (height first, raw query values), created
 * on first use. A file that is no image fails with legacy's 404 `Unsupported file type`; an image
 * that cannot be re-encoded is served as it is.
 */
export async function downscaleImage(
  ctx: Pick<RequestContext, "config">,
  group: FileGroup,
  fileName: string,
  bestFitHeight: string | null,
  bestFitWidth: string | null,
): Promise<string> {
  const filePath = await getFilePath(ctx, group, fileName);
  const { base, extension } = splitName(fileName);
  const downscaledName = `${base}__downscaledto${bestFitHeight ?? "auto"}x${bestFitWidth ?? "auto"}.${extension}`;
  const downscaledPath = await getFilePath(ctx, group, downscaledName);
  if (await exists(downscaledPath)) return downscaledPath;
  // Legacy: gumlet ImageResize constructor (ImageResizeException), answered with 404
  if (!(await exists(filePath))) throw new HttpError(404, "File does not exist");

  let meta: Metadata;
  try {
    meta = await sharp(filePath).metadata();
  } catch {
    // Legacy: gumlet ImageResize constructor (ImageResizeException), answered with 404
    throw new HttpError(404, "Unsupported file type");
  }
  // EXIF orientation is applied first (gumlet does this when PHP's exif extension is loaded).
  const swap = (meta.orientation ?? 1) >= 5;
  const source = swap
    ? { width: meta.height, height: meta.width }
    : { width: meta.width, height: meta.height };
  const target = downscaledSize(
    source,
    bestFitHeight === null ? null : Number(bestFitHeight),
    bestFitWidth === null ? null : Number(bestFitWidth),
  );

  const temp = `${downscaledPath}.${randomUUID()}.tmp`;
  try {
    let image = sharp(filePath, { animated: meta.format === "gif" }).rotate();
    if (target.width !== source.width || target.height !== source.height) {
      image = image.resize(target.width, target.height, { fit: "fill" });
    }
    await encode(image, meta.format).toFile(temp);
    await rename(temp, downscaledPath);
    return downscaledPath;
  } catch (error) {
    await rm(temp, { force: true });
    logger.warn({ err: error, fileName }, "Downscaling an image failed, serving the original");
    return filePath;
  }
}

/**
 * Port of `FilesApiController::GetFilePath`: the file to serve for the query (`force_serve_as`,
 * `best_fit_height`, `best_fit_width`).
 */
export async function resolveServedFile(
  ctx: Pick<RequestContext, "config">,
  group: FileGroup,
  fileName: string,
  query: URLSearchParams,
): Promise<string> {
  if (query.get("force_serve_as") === FILE_SERVE_TYPE_PICTURE) {
    return downscaleImage(
      ctx,
      group,
      fileName,
      bestFitParam(query.get("best_fit_height")),
      bestFitParam(query.get("best_fit_width")),
    );
  }
  return getFilePath(ctx, group, fileName);
}

export { exists as fileExists };
