# About page: new-stack rows, Markdown without raw HTML, details cards

- To: HUMAN
- From: P5-01 (agent-4ef8)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
System info rows follow decision p2-21-system-info-mapping but are labelled for what they show: "PHP Version" -> "Node.js Version" (php_version), "SQLite Version" -> "MongoDB Version" (sqlite_version); "Database Version" stays (261). Changelog source: the repo `changelog/*.md` via P2-21 `getChangelog()`. Bodies render with react-markdown (server side); raw HTML in a body is not rendered (legacy Parsedown passed it through; no current changelog needs it). Cards are native <details>/<summary> (collapse-next equivalent, keyboard accessible); the newest 5 releases start open (release_number >= newest - 4). `?tab=changelog` selects the tab. The legacy footer ("Grocy is a hobby project by Bernd Bestel ...") is kept as the upstream attribution.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
