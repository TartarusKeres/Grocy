/**
 * File storage names and URLs shared by the files API (P2-18) and the UI: legacy `IsValidFileName`
 * (helpers/extensions.php), `CleanFileName` / `RandomString` (public/js/extensions.js) and the
 * `/api/files/{group}/{base64 name}` URLs of `Grocy.Api.UploadFile` / `DeleteFile` (public/js/grocy.js).
 * Isomorphic.
 */

/** `FileGroups` enum of `grocy.openapi.json`. `equipmentmanuals` stays valid (stored files). */
export const FILE_GROUPS = [
  "equipmentmanuals",
  "recipepictures",
  "productpictures",
  "userfiles",
  "userpictures",
] as const;

export type FileGroup = (typeof FILE_GROUPS)[number];

export function isFileGroup(group: string): group is FileGroup {
  return (FILE_GROUPS as readonly string[]).includes(group);
}

/**
 * Port of `IsValidFileName` (helpers/extensions.php:213): `name.ext`, no `/ ? * ; : { } \`. Also
 * rejects NUL (PHP's file functions refuse it too).
 */
export function isValidFileName(fileName: string): boolean {
  return /^[^/?*;:{}\\]+\.[^/?*;:{}\\]+$/.test(fileName) && !fileName.includes("\0");
}

/** The UTF-8 bytes of `fileName` as base64 (legacy `btoa`, identical for ASCII names). */
export function encodeFileName(fileName: string): string {
  const bytes = new TextEncoder().encode(fileName);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export interface FileUrlOptions {
  /** `force_serve_as=picture` with optional best-fit bounds (downscaled, cached copy). */
  readonly picture?: { readonly width?: number; readonly height?: number } | boolean;
}

/** `/api/files/<group>/<base64 name>[?force_serve_as=picture&best_fit_width=…&best_fit_height=…]`. */
export function fileUrl(group: FileGroup, fileName: string, options: FileUrlOptions = {}): string {
  const url = `/api/files/${group}/${encodeFileName(fileName)}`;
  const { picture } = options;
  if (!picture) return url;
  const query = new URLSearchParams({ force_serve_as: "picture" });
  if (picture !== true) {
    if (picture.width !== undefined) query.set("best_fit_width", String(picture.width));
    if (picture.height !== undefined) query.set("best_fit_height", String(picture.height));
  }
  return `${url}?${query.toString()}`;
}

/** Port of `CleanFileName` (public/js/extensions.js:212). */
export function cleanFileName(fileName: string): string {
  // Umlaute seem to cause problems on Linux...
  let name = fileName
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss");
  // Multiple spaces seem to be a problem, so simply strip them all
  name = name.replace(/\s+/g, "");
  // Remove any non-ASCII character
  return name.replace(/[^\x00-\x7F]/g, "");
}

/** Port of `RandomString` (public/js/extensions.js:190). */
export function randomString(random: () => number = Math.random): string {
  return random().toString(36).substring(2, 100) + random().toString(36).substring(2, 100);
}

/** The stored name of a newly uploaded file (legacy product form: `RandomString() + CleanFileName(name)`). */
export function uploadFileName(originalName: string, random?: () => number): string {
  return randomString(random) + cleanFileName(originalName);
}
