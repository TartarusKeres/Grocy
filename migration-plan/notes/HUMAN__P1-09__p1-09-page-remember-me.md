# Pages authenticate with the remember-me token without renewing the access cookie

- To: HUMAN
- From: P1-09 (agent-4db4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy SessionAuthMiddleware mints a new access token and sets its cookie whenever the access token is invalid and the remember-me token is valid. Next.js Server Components cannot set cookies, so page renders (getPageRequestContext / loadShellData) accept a valid remember-me token on its own (last_used is updated) without minting. API route handlers (apiRoute, via createApiContextResolver) can set cookies and do the full legacy renewal: remove the invalid access cookie, create a new access token, re-set the remember-me cookie with a fresh 180-day expiry. The UI calls the API on every page, so the access cookie is renewed on the first API request. proxy.ts accepts either cookie as "present".

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
