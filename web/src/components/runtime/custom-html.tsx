// Owner WP: P6-01
/**
 * `data/custom_css.html` and `data/custom_js.html` (legacy `layout/default.blade.php` includes both
 * raw when they exist). Admin-controlled files in the data directory, rendered unescaped like legacy.
 * Read on every request (no restart needed after editing them).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { getConfig } from "@/server/config";

import { CustomJs } from "./custom-js";

/** The file's content, or `null` when it does not exist or cannot be read. */
export async function readCustomHtml(
  name: "custom_css.html" | "custom_js.html",
  dataPath: string = getConfig().dataPath,
): Promise<string | null> {
  try {
    return await readFile(path.join(dataPath, name), "utf8");
  } catch {
    return null;
  }
}

/** Legacy position: end of <head>; rendered first in <body> (style and link elements apply there too). */
export async function CustomCss() {
  const html = await readCustomHtml("custom_css.html");
  if (html === null) return null;
  return <div hidden data-custom-html="css" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Legacy position: end of <body>, after the app scripts. Scripts run once per full page load. */
export async function CustomJsHtml() {
  const html = await readCustomHtml("custom_js.html");
  if (html === null) return null;
  return <CustomJs html={html} />;
}
