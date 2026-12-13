# RichTextContent sanitises in the browser with the DOM, not sanitize-html

- To: HUMAN
- From: P4-09 (agent-7b76)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Stored rich text is already purified by the API on write (P1-08). The renderer adds defence in depth with a small DOM-based sanitiser (same allow-list as the API, plus URL-scheme checks, sandboxed iframes, rel=noopener links) instead of bundling sanitize-html/postcss into the client. It renders nothing during SSR and fills in after hydration, so unsanitised markup is never emitted.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
