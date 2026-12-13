# proxy.ts: cookie-presence redirect for every non-API, non-asset path except / and /login

- To: HUMAN
- From: P1-09 (agent-4db4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The proxy matcher covers every path except /api/**, /_next/**, /manifest and files with an extension. Without either session cookie such a request is redirected to /login (307). It is skipped entirely in auth-bypass modes and with the reverse-proxy provider. Unknown paths without a cookie therefore go to /login rather than a 404 (legacy's 404 came from routing before auth). Real validation is in (app)/layout.tsx (getPageRequestContext) and apiRoute().

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
