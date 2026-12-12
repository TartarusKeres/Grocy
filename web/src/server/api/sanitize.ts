import "server-only";

import sanitizeHtml from "sanitize-html";

import { CSS_COLOR_KEYWORDS } from "./css-colors";

// Owner WP: P1-08
/**
 * Port of the value filtering in `BaseApiController::GetParsedAndFilteredRequestBody`
 * (controllers/Api/BaseApiController.php, lines 158-199): every top-level body value that is not a
 * boolean and not an array/object runs through HTMLPurifier with the legacy allow-list, then
 * `&amp;`, `&gt;` and `&lt;` are un-escaped.
 *
 * HTMLPurifier is emulated with `sanitize-html` plus our own `style` filter. The corpus in
 * `sanitize-corpus/` holds the real HTMLPurifier 4.19 output; `sanitize.test.ts` lists the few
 * known differences.
 */

/** `HTML.Allowed`: tag → attributes (besides the global `style`, `class`, `id`). */
const ALLOWED: Readonly<Record<string, readonly string[]>> = {
  div: [],
  b: [],
  strong: [],
  i: [],
  em: [],
  u: [],
  // `target` is in the legacy list, but HTMLPurifier drops it (Attr.AllowedFrameTargets is empty).
  a: ["href", "title"],
  iframe: ["src", "width", "height", "frameborder"],
  ul: [],
  ol: [],
  li: [],
  p: [],
  br: [],
  span: [],
  img: ["width", "height", "alt", "src"],
  table: ["border", "width"],
  tbody: [],
  tr: [],
  td: [],
  th: [],
  blockquote: [],
  h1: [],
  h2: [],
  h3: [],
  h4: [],
  h5: [],
  h6: [],
};

const GLOBAL_ATTRIBUTES = ["style", "class", "id"];

/** Characters HTMLPurifier's `Encoder::cleanUTF8` strips (non-SGML control characters). */
// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const CONTROL_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

const ID_PATTERN = /^[A-Za-z][A-Za-z0-9_:.-]*$/;

const LENGTH = String.raw`(?:\d+|\d*\.\d+)(?:px|em|ex|pt|pc|in|cm|mm|rem)`;
const NON_NEGATIVE_LENGTH = new RegExp(`^(?:0|${LENGTH})$`, "i");
const NON_NEGATIVE_LENGTH_OR_PERCENT = new RegExp(`^(?:0|${LENGTH}|(?:\\d+|\\d*\\.\\d+)%)$`, "i");
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_COLOR = /^rgba?\(\s*\d{1,3}%?\s*(?:,\s*\d{1,3}%?\s*){2}(?:,\s*(?:\d*\.)?\d+\s*)?\)$/i;
const FONT_FAMILY =
  /^(?:\s*(?:'[^'"\\;]*'|"[^'"\\;]*"|[A-Za-z0-9 _-]+)\s*)(?:,(?:\s*(?:'[^'"\\;]*'|"[^'"\\;]*"|[A-Za-z0-9 _-]+)\s*))*$/;
const FONT_SHORTHAND = /^[A-Za-z0-9\s,.'"%/-]+$/;

const FONT_SIZE_KEYWORDS = new Set([
  "xx-small",
  "x-small",
  "small",
  "medium",
  "large",
  "x-large",
  "xx-large",
  "larger",
  "smaller",
]);
const FONT_WEIGHTS = new Set([
  "normal",
  "bold",
  "bolder",
  "lighter",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
]);
const FONT_STYLES = new Set(["normal", "italic", "oblique"]);
const TEXT_ALIGNS = new Set(["left", "right", "center", "justify"]);
const TEXT_DECORATIONS = new Set(["underline", "overline", "line-through", "blink"]);

function color(value: string): string | null {
  const keyword = CSS_COLOR_KEYWORDS.get(value.toLowerCase());
  if (keyword) return keyword;
  if (HEX_COLOR.test(value)) return value;
  if (RGB_COLOR.test(value)) return value.replace(/\s+/g, "").toLowerCase();
  return null;
}

function sizeValue(value: string, keywords: readonly string[] = []): string | null {
  const lower = value.toLowerCase();
  if (keywords.includes(lower)) return lower;
  return NON_NEGATIVE_LENGTH_OR_PERCENT.test(value) ? lower : null;
}

/** `CSS.AllowedProperties` with a validator per property (`null` = drop the declaration). */
const CSS_PROPERTIES: Readonly<Record<string, (value: string) => string | null>> = {
  font: (v) => (FONT_SHORTHAND.test(v) ? v : null),
  "font-size": (v) => sizeValue(v, [...FONT_SIZE_KEYWORDS]),
  "font-weight": (v) => (FONT_WEIGHTS.has(v.toLowerCase()) ? v.toLowerCase() : null),
  "font-style": (v) => (FONT_STYLES.has(v.toLowerCase()) ? v.toLowerCase() : null),
  "font-family": (v) =>
    FONT_FAMILY.test(v)
      ? v
          .split(",")
          .map((part) => part.trim())
          .join(", ")
      : null,
  "text-decoration": (v) => {
    const parts = v.toLowerCase().split(/\s+/);
    if (parts.length === 1 && parts[0] === "none") return "none";
    return parts.every((p) => TEXT_DECORATIONS.has(p)) ? parts.join(" ") : null;
  },
  "padding-left": (v) =>
    NON_NEGATIVE_LENGTH.test(v) || /^(?:\d+|\d*\.\d+)%$/.test(v) ? v.toLowerCase() : null,
  color,
  "background-color": color,
  "text-align": (v) => (TEXT_ALIGNS.has(v.toLowerCase()) ? v.toLowerCase() : null),
  width: (v) => sizeValue(v, ["auto"]),
  height: (v) => sizeValue(v, ["auto"]),
};

/**
 * Port of HTMLPurifier's `style` attribute handling for the legacy `CSS.AllowedProperties`:
 * unknown properties and invalid values are dropped, `!important` is removed, colour names become
 * hex, the last declaration of a property wins, output is `prop:value;` without spaces.
 * Returns `null` when nothing is left (the attribute is then removed).
 */
export function filterStyle(style: string): string | null {
  const kept = new Map<string, string>();
  for (const declaration of style.split(";")) {
    const colon = declaration.indexOf(":");
    if (colon === -1) continue;
    const property = declaration.slice(0, colon).trim().toLowerCase();
    const validate = CSS_PROPERTIES[property];
    if (!validate) continue;
    const raw = declaration
      .slice(colon + 1)
      .replace(/!\s*important\s*$/i, "")
      .trim();
    if (raw === "" || /[\\(]/.test(raw.replace(/^rgba?\(/i, ""))) continue;
    const value = validate(raw);
    if (value !== null) kept.set(property, value);
  }
  if (kept.size === 0) return null;
  return [...kept].map(([p, v]) => `${p}:${v};`).join("");
}

/** Magic bytes of the image types HTMLPurifier's `data:` URI filter accepts. */
const DATA_IMAGE_SIGNATURES: Readonly<Record<string, string>> = {
  png: "89504e47",
  jpeg: "ffd8ff",
  gif: "47494638",
};

/**
 * HTMLPurifier's `data` scheme only accepts base64 PNG, JPEG and GIF images whose bytes really are
 * such an image (it calls `getimagesize`). We check the type and the file signature.
 */
function isValidDataImage(uri: string): boolean {
  const match = /^data:image\/(png|jpeg|gif);base64,([A-Za-z0-9+/=\s]+)$/i.exec(uri);
  if (!match) return false;
  const signature = DATA_IMAGE_SIGNATURES[match[1]!.toLowerCase()]!;
  const head = Buffer.from(match[2]!.slice(0, 16), "base64").toString("hex");
  return head.startsWith(signature);
}

function basename(src: string): string {
  const path = src.split(/[?#]/)[0] ?? "";
  return path.slice(path.lastIndexOf("/") + 1);
}

function filterAttributes(
  tagName: string,
  attribs: Record<string, string>,
  seenIds: Set<string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(attribs)) {
    if (name === "style") {
      const style = filterStyle(value);
      if (style !== null) out.style = style;
    } else if (name === "id") {
      // Attr.EnableID: must be a valid, unique id.
      if (ID_PATTERN.test(value) && !seenIds.has(value)) {
        seenIds.add(value);
        out.id = value;
      }
    } else if (name === "class") {
      const classes = value.trim().split(/\s+/).filter(Boolean);
      if (classes.length > 0) out.class = classes.join(" ");
    } else if (name === "title" && value.includes('"')) {
      // HTMLPurifier drops a title containing a double quote.
      continue;
    } else if ((name === "href" || name === "src") && value.trim() !== "") {
      if (/^\s*data:/i.test(value) && !isValidDataImage(value.trim())) continue;
      out[name] = value
        .trim()
        .replace(/^([a-z][a-z0-9+.-]*):/i, (s) => s.toLowerCase())
        .replace(/ /g, "%20");
    } else if (name !== "href" && name !== "src") {
      out[name] = value;
    }
  }
  // HTMLPurifier adds a required `alt` from the file name.
  if (tagName === "img" && out.src !== undefined && out.alt === undefined) {
    out.alt = basename(out.src);
  }
  return out;
}

/** Port of `HTMLPurifier::purify()` with the legacy configuration. */
export function purifyHtml(html: string): string {
  const input = html
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, "")
    // HTMLPurifier keeps CDATA content as text.
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, text: string) =>
      text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"),
    )
    // HTMLPurifier reads a trailing unterminated `<tag` as a tag ("a<b" -> "a<b></b>").
    .replace(/<([A-Za-z][A-Za-z0-9]*)$/, "<$1>");
  const seenIds = new Set<string>();
  const allowedAttributes: Record<string, string[]> = { "*": GLOBAL_ATTRIBUTES };
  for (const [tag, attributes] of Object.entries(ALLOWED)) {
    allowedAttributes[tag] = [...attributes];
  }
  return sanitizeHtml(input, {
    allowedTags: Object.keys(ALLOWED),
    allowedAttributes,
    allowedSchemes: ["http", "https", "data"],
    allowedSchemesAppliedToAttributes: ["href", "src"],
    allowProtocolRelative: true,
    allowedIframeHostnames: undefined,
    parseStyleAttributes: false,
    disallowedTagsMode: "discard",
    selfClosing: ["img", "br"],
    transformTags: {
      "*": (tagName, attribs) => ({
        tagName,
        attribs: filterAttributes(tagName, attribs, seenIds),
      }),
    },
    // HTMLPurifier removes an <img> without (a valid) src.
    exclusiveFilter: (frame) => frame.tag === "img" && !frame.attribs.src,
  });
}

/** The legacy un-escaping after purification ("Allow some special chars"). */
function unescapeSpecialChars(value: string): string {
  return value.replaceAll("&amp;", "&").replaceAll("&gt;", ">").replaceAll("&lt;", "<");
}

/**
 * Filters one top-level body value like legacy.
 *
 * - booleans, arrays and objects (PHP arrays) are kept unchanged;
 * - `null` becomes `""` (`purify(null)`; notes/ALL__P0-02: stored as `''`, not NULL);
 * - strings are purified and un-escaped;
 * - numbers stay numbers (deviation: legacy turned them into strings, which SQLite's column
 *   affinity turned back), but non-integers are rounded to 14 significant digits like PHP's
 *   float-to-string conversion (`1.3333333333333333` → `1.3333333333333`).
 */
export function filterBodyValue(value: unknown): unknown {
  if (value === null) return "";
  if (typeof value === "number") {
    return Number.isSafeInteger(value) ? value : Number(value.toPrecision(14));
  }
  if (typeof value === "string") return unescapeSpecialChars(purifyHtml(value));
  return value;
}

/** Applies {@link filterBodyValue} to every top-level value of a parsed JSON body. */
export function filterRequestBody(body: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    out[key] = filterBodyValue(value);
  }
  return out;
}
