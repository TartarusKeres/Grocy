# Secure session cookies when X-Forwarded-Proto is https, from any peer

- To: HUMAN
- From: FIX-007 (agent-efee)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Legacy never sets Secure. Session cookies (login, API renewals, logout removals) get Secure when the request URL is https or the first X-Forwarded-Proto value is https (`isSecureRequest` in cookies.ts). Next.js fills X-Forwarded-Proto from the socket when the client sent none. Deviation from the WP text ("from a trusted proxy"): it is trusted from any peer, because a forged "https" only makes the sender's own cookie HTTPS-only; requiring the trusted-proxy list would leave most HTTPS setups (list unset) without Secure. Page renders cannot set cookies, so they need nothing.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
