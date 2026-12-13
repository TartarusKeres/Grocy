// Owner WP: P6-01
/** PWA manifest of a page (port of `SystemController::Manifest`), isomorphic. */

export interface WebManifest {
  readonly name: string;
  readonly short_name: string;
  readonly icons: readonly {
    readonly src: string;
    readonly sizes: string;
    readonly type: string;
  }[];
  readonly start_url: string | null;
  readonly background_color: string;
  readonly theme_color: string;
  readonly display: "standalone";
}

/** Lenient base64 decode like PHP's `base64_decode` (skips invalid characters). */
function decodeBase64(value: string): string {
  // A raw `+` in a query string arrives as a space.
  let cleaned = value.replace(/ /g, "+").replace(/[^A-Za-z0-9+/]/g, "");
  if (cleaned.length % 4 === 1) cleaned = cleaned.slice(0, -1); // PHP drops a dangling sextet
  const binary = atob(cleaned.padEnd(Math.ceil(cleaned.length / 4) * 4, "="));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

function encodeBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/**
 * Builds the manifest from the `data` query parameter. Like legacy `explode('#', …)`: the title is
 * the part before the first `#`, `start_url` the part between the first and second `#` (`null` if
 * missing).
 */
export function buildWebManifest(data: string | null): WebManifest {
  const parts = decodeBase64(data ?? "").split("#");
  const title = parts[0] ?? "";
  return {
    name: `Grocy ${title}`,
    short_name: `Grocy ${title}`,
    icons: [{ src: "./img/icon-1024.png", sizes: "1024x1024", type: "image/png" }],
    start_url: parts[1] ?? null,
    background_color: "#333131",
    theme_color: "#333131",
    display: "standalone",
  };
}

/** Page title without the `" | Grocy"` suffix of the root metadata template. */
export function pageTitleOf(documentTitle: string): string {
  return documentTitle.replace(/ \| Grocy$/, "").replace(/^Grocy$/, "");
}

/** `href` of `<link rel="manifest">`, like legacy: `/manifest?data=base64('<title>#<URL>')`. */
export function manifestHref(basePath: string, title: string, url: string): string {
  return `${basePath}/manifest?data=${encodeURIComponent(encodeBase64(`${title}#${url}`))}`;
}
