// Owner WP: P4-09
import { EDITOR_TAGS, RICH_TEXT_ALLOWED, RICH_TEXT_GLOBAL_ATTRIBUTES } from "./allow-list";

/** Elements removed with their content (everything else outside the allow-list is unwrapped). */
const DROP_WITH_CONTENT = new Set([
  "script",
  "style",
  "template",
  "noscript",
  "object",
  "embed",
  "applet",
  "frame",
  "frameset",
  "head",
  "title",
  "meta",
  "link",
  "base",
  "svg",
  "math",
  "textarea",
  "select",
  "button",
  "input",
  "form",
]);

const URL_ATTRIBUTES = new Set(["href", "src"]);
const SAFE_URL = /^(?:https?:|mailto:|tel:|[^a-z]|[a-z0-9+.-]+(?:[^a-z0-9+.:-]|$))/i;
const SAFE_DATA_IMAGE = /^data:image\/(?:png|gif|jpe?g|webp|bmp);base64,[a-z0-9+/=\s]+$/i;
const UNSAFE_STYLE = /url\s*\(|expression\s*\(|javascript:|@import|behavior\s*:|-moz-binding/i;

function safeUrl(value: string, tag: string, attr: string): boolean {
  // Browsers ignore whitespace and control characters inside the scheme.
  const compact = value.replace(/[\u0000- ]/g, "");
  if (tag === "img" && attr === "src" && /^data:/i.test(compact))
    return SAFE_DATA_IMAGE.test(compact);
  if (tag === "iframe") return /^https?:\/\//i.test(compact);
  return SAFE_URL.test(compact);
}

function cleanElement(el: Element): void {
  const tag = el.tagName.toLowerCase();
  const allowed = RICH_TEXT_ALLOWED[tag] ?? [];
  for (const { name, value } of [...el.attributes]) {
    const attr = name.toLowerCase();
    const keep =
      (allowed.includes(attr) || RICH_TEXT_GLOBAL_ATTRIBUTES.includes(attr)) &&
      !(URL_ATTRIBUTES.has(attr) && !safeUrl(value, tag, attr)) &&
      !(attr === "style" && UNSAFE_STYLE.test(value));
    if (!keep) el.removeAttribute(name);
  }
  if (tag === "a" && el.hasAttribute("href"))
    el.setAttribute("rel", "noopener noreferrer nofollow");
  if (tag === "img") el.setAttribute("loading", "lazy");
  if (tag === "iframe") {
    if (!el.hasAttribute("src")) {
      el.remove();
      return;
    }
    el.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-presentation");
    el.setAttribute("loading", "lazy");
  }
}

function walk(parent: Node): void {
  for (const child of [...parent.childNodes]) {
    if (child.nodeType === 8 /* comment */) {
      child.remove();
      continue;
    }
    if (child.nodeType !== 1 /* element */) continue;
    const el = child as Element;
    const tag = el.tagName.toLowerCase();
    if (DROP_WITH_CONTENT.has(tag) || el.namespaceURI !== "http://www.w3.org/1999/xhtml") {
      el.remove();
      continue;
    }
    walk(el);
    if (!(tag in RICH_TEXT_ALLOWED)) {
      el.replaceWith(...el.childNodes);
      continue;
    }
    cleanElement(el);
  }
}

function parse(html: string): HTMLTemplateElement | null {
  if (typeof document === "undefined") return null;
  const template = document.createElement("template");
  template.innerHTML = html;
  return template;
}

/**
 * Sanitises stored rich text for display: the API allow-list plus URL-scheme checks, sandboxed
 * iframes and `rel="noopener"` links. Needs a DOM (browser or jsdom); returns `null` without one.
 * The API already purified the HTML on write; this is defence in depth.
 */
export function sanitizeRichText(html: string | null | undefined): string | null {
  if (!html) return "";
  const template = parse(html);
  if (!template) return null;
  walk(template.content);
  return template.innerHTML;
}

/** `true` when the HTML uses markup the visual editor cannot keep (see `EDITOR_TAGS`). */
export function hasUnsupportedMarkup(html: string | null | undefined): boolean {
  if (!html) return false;
  const template = parse(html);
  if (!template) return false;
  for (const el of template.content.querySelectorAll("*")) {
    const tag = el.tagName.toLowerCase();
    if (!EDITOR_TAGS.has(tag)) return true;
    for (const { name, value } of [...el.attributes]) {
      const attr = name.toLowerCase();
      if (tag === "a" && (attr === "href" || attr === "title")) continue;
      if (tag === "img" && ["src", "alt", "width", "height"].includes(attr)) continue;
      if (tag === "img" && attr === "class" && value.trim() === "img-fluid") continue;
      return true;
    }
  }
  return false;
}

/** Tiptap serialises an empty document as `<p></p>`; store that as `""`. */
export function normalizeEditorHtml(html: string): string {
  return /^(?:<p>(?:<br\s*\/?>)?<\/p>)*$/.test(html.trim()) ? "" : html;
}
