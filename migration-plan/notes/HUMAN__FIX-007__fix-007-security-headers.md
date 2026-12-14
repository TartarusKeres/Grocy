# Hardening headers via next.config headers(); file responses Cache-Control private

- To: HUMAN
- From: FIX-007 (agent-efee)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Every response gets X-Frame-Options: SAMEORIGIN, X-Content-Type-Options: nosniff, Referrer-Policy: same-origin (next.config.ts `SECURITY_HEADERS`; legacy sent none). XFO rather than CSP frame-ancestors, because the files route sets its own Content-Security-Policy (sandbox) for active content and a second CSP would combine. Consequence: Grocy can no longer be framed by another origin (dashboards); documented in deploy.md. Own iframes (rich-text embeds of other sites) and the camera scanner are unaffected (XFO only governs framing of our pages; getUserMedia needs no header). Checked in next dev: headers on pages and on /api/files without duplicates.
CACHE_CONTROL_CACHED is now "private, max-age=2592000" (security.md L3; legacy without private). The files upload size limit (security.md L1) is NOT added: it needs a size choice and stays accepted as legacy.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
