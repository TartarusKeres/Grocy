# Logout also expires the session cookies

- To: HUMAN
- From: P1-09 (agent-4db4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
LoginController::Logout deletes the session tokens but leaves the cookies; the next request then finds them invalid and removes them. /logout now also sends expired Set-Cookie headers for both cookies, so proxy.ts (cookie presence only) redirects straight to /login instead of letting a dead cookie through. Redirect target stays "/" like legacy.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
