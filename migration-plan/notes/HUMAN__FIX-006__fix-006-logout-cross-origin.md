# GET /logout started by another origin keeps the session

- To: HUMAN
- From: FIX-006 (agent-f7c5)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Finding L1: legacy logs out on any GET /logout, so any site can force a logout. Now, when Sec-Fetch-Site is cross-site or same-site (or a foreign Origin without it), /logout still answers 302 to / but deletes no session and sets no cookies. Same-origin clicks, typed URLs and bookmarks (Sec-Fetch-Site none) and header-less clients log out as before. Deliberate difference from legacy; cost is that a logout link on another app of the same domain no longer logs out.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
