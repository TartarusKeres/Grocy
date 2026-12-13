// Owner WP: P2-18
import "server-only";

import { open } from "node:fs/promises";

const SNIFF_BYTES = 512;

function startsWith(head: Buffer, bytes: readonly number[], offset = 0): boolean {
  return bytes.every((b, i) => head[offset + i] === b);
}

function ascii(head: Buffer, start: number, end: number): string {
  return head.subarray(start, end).toString("latin1");
}

/**
 * The MIME type of a file's first bytes, like PHP's `mime_content_type` (libmagic) for the file
 * kinds Grocy stores: images, PDFs, archives and text. Unknown binary data is
 * `application/octet-stream`; an empty file `application/x-empty`.
 */
export function sniffContentType(head: Buffer): string {
  if (head.length === 0) return "application/x-empty";
  if (startsWith(head, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (ascii(head, 0, 4) === "GIF8") return "image/gif";
  if (ascii(head, 0, 4) === "RIFF" && ascii(head, 8, 12) === "WEBP") return "image/webp";
  if (ascii(head, 0, 2) === "BM") return "image/bmp";
  if (startsWith(head, [0x49, 0x49, 0x2a, 0x00]) || startsWith(head, [0x4d, 0x4d, 0x00, 0x2a])) {
    return "image/tiff";
  }
  if (ascii(head, 4, 8) === "ftyp") {
    const brand = ascii(head, 8, 12);
    if (brand === "avif" || brand === "avis") return "image/avif";
    if (/^(heic|heix|mif1|msf1)$/.test(brand)) return "image/heic";
  }
  if (ascii(head, 0, 5) === "%PDF-") return "application/pdf";
  if (startsWith(head, [0x50, 0x4b, 0x03, 0x04])) return "application/zip";

  if (head.includes(0)) return "application/octet-stream";
  const text = head.toString("utf8").replace(/^﻿/, "").trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(text)) {
    return "image/svg+xml";
  }
  if (/^<!DOCTYPE html|^<html[\s>]/i.test(text)) return "text/html";
  return "text/plain";
}

/** {@link sniffContentType} of a file on disk. */
export async function fileContentType(filePath: string): Promise<string> {
  const handle = await open(filePath, "r");
  try {
    const head = Buffer.alloc(SNIFF_BYTES);
    const { bytesRead } = await handle.read(head, 0, SNIFF_BYTES, 0);
    return sniffContentType(head.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}
