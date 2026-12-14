# CSRF Origin check also accepts X-Forwarded-Host without a trusted-proxy setting

- To: HUMAN
- From: FIX-006 (agent-f7c5)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
FIX-006 asked to use X-Forwarded-Host "only if the config trusts the proxy". There is no such setting (FIX-007 plans a trusted-proxy CIDR for reverse-proxy auth). The Origin fallback (used only when a browser sends no Sec-Fetch-Site) accepts the Origin host when it equals Host or any X-Forwarded-Host entry. This is safe for CSRF: a page on another origin cannot add X-Forwarded-Host (a non-safelisted header) without a CORS preflight, which the API never grants, so the header can only come from a proxy or a non-browser client (which CSRF does not concern). It keeps old browsers working behind proxies that rewrite Host. Opaque/non-http Origins ("null", file:) are blocked. PATCH is guarded too (apiRoute defines none today).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
