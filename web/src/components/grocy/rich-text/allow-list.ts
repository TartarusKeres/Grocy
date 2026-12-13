// Owner WP: P4-09
/**
 * The legacy HTMLPurifier allow-list (`BaseApiController::GetParsedAndFilteredRequestBody`,
 * `HTML.Allowed`), as the API applies it (`src/server/api/sanitize.ts`, P1-08). Client code cannot
 * import the server module, so the list is mirrored here; `sanitize.test.tsx` checks both agree.
 */
export const RICH_TEXT_ALLOWED: Readonly<Record<string, readonly string[]>> = {
  div: [],
  b: [],
  strong: [],
  i: [],
  em: [],
  u: [],
  // `target` is in the legacy list, but HTMLPurifier drops it.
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

/** Attributes allowed on every element (`*[style|class|id]`). */
export const RICH_TEXT_GLOBAL_ATTRIBUTES: readonly string[] = ["style", "class", "id"];

/**
 * What the visual editor can represent without loss. Content with anything else (tables, iframes,
 * spans, inline styles, …) opens in the HTML source view so saving does not drop it.
 */
export const EDITOR_TAGS: ReadonlySet<string> = new Set([
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "a",
  "ul",
  "ol",
  "li",
  "blockquote",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "img",
]);
