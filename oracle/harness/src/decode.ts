import { createHash } from "node:crypto";
import { parseIcs } from "./ics.ts";
import { imageSize } from "./image.ts";

/** Text bodies longer than this are stored as a hash only. */
export const MAX_TEXT_LENGTH = 64 * 1024;

export type DecodedBody =
  | { kind: "empty" }
  | { kind: "json"; value: unknown }
  | { kind: "text"; value: string }
  | { kind: "text-hash"; sha256: string; size: number }
  | { kind: "ics"; calendar: Record<string, string>; events: Array<Record<string, string>> }
  | { kind: "image"; width: number | null; height: number | null; sha256: string; size: number }
  | { kind: "binary"; sha256: string; size: number };

/**
 * How binary bodies are compared:
 * - "auto": images by pixel size, everything else by content hash
 * - "hash": by content hash
 * - "type": not at all (status and content type only)
 */
export type BinaryMode = "auto" | "hash" | "type";

/** Lower-cases and trims a media type and drops `charset=utf-8`, which is the default. */
export function normalizeContentType(value: string | null | undefined): string | null {
  if (!value) return null;
  const parts = value
    .split(";")
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p !== "" && p.replace(/\s+/g, "") !== "charset=utf-8");
  return parts.join("; ");
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isTextual(contentType: string | null): boolean {
  if (!contentType) return false;
  return (
    contentType.startsWith("text/") ||
    /[/+](json|xml|javascript|ecmascript|x-www-form-urlencoded)\b/.test(contentType)
  );
}

function looksLikeUtf8Text(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

export function decodeBody(bytes: Uint8Array, rawContentType: string | null): DecodedBody {
  if (bytes.byteLength === 0) return { kind: "empty" };
  const contentType = normalizeContentType(rawContentType);

  if (contentType?.startsWith("text/calendar")) {
    return { kind: "ics", ...parseIcs(new TextDecoder().decode(bytes)) };
  }
  if (contentType?.startsWith("image/")) {
    const size = imageSize(bytes);
    return {
      kind: "image",
      width: size?.width ?? null,
      height: size?.height ?? null,
      sha256: sha256(bytes),
      size: bytes.byteLength,
    };
  }
  if (isTextual(contentType) || (contentType === null && looksLikeUtf8Text(bytes))) {
    const text = new TextDecoder().decode(bytes);
    // Legacy does not always label JSON as such, so JSON is detected by content, not by header.
    // The content type is compared separately (headers).
    const trimmed = text.trim();
    if (contentType?.includes("json") || trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return { kind: "json", value: JSON.parse(text) };
      } catch {
        // not JSON after all
      }
    }
    if (text.length > MAX_TEXT_LENGTH) {
      return { kind: "text-hash", sha256: sha256(bytes), size: bytes.byteLength };
    }
    return { kind: "text", value: text };
  }
  return { kind: "binary", sha256: sha256(bytes), size: bytes.byteLength };
}
