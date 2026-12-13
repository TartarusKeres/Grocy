// Owner WP: P4-09
/**
 * Rich text: `RichTextEditor` (Tiptap, replaces legacy summernote) and `RichTextContent` (safe
 * renderer for stored HTML such as recipe descriptions and product notes).
 */
export { EDITOR_TAGS, RICH_TEXT_ALLOWED, RICH_TEXT_GLOBAL_ATTRIBUTES } from "./allow-list";
export { RichTextContent, type RichTextContentProps } from "./rich-text-content";
export { RichTextEditor, type RichTextEditorProps } from "./rich-text-editor";
export { hasUnsupportedMarkup, normalizeEditorHtml, sanitizeRichText } from "./sanitize";
