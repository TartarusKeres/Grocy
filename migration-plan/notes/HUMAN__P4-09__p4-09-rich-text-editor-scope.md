# Rich text editor: allow-list subset in the visual editor, HTML source view for the rest

- To: HUMAN
- From: P4-09 (agent-7b76)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy summernote offers font size, colour, alignment, tables, video embeds and a code view. The installed Tiptap packages (starter-kit, react, pm) cover paragraphs, headings, bold/italic/underline, lists, quotes and links; images use a small custom node. The visual editor offers exactly that subset, all inside the API allow-list (strike, code, code blocks and horizontal rules are disabled because HTMLPurifier strips them). Content using anything else (tables, iframes, spans, inline styles, classes) opens in the HTML source view (legacy "codeview") with a hint, so existing descriptions are never silently stripped; the user can switch to the visual editor explicitly. No new dependencies were added.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
