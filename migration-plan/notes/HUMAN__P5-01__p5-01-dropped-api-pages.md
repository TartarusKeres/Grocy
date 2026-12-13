# Dropped /api and API key pages answer 404

- To: HUMAN
- From: P5-01 (agent-4ef8)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
ADR-011 drops the API docs page and API keys. `/api`, `/manageapikeys` call notFound() and `/manageapikeys/new` returns 404, marked `// Dropped by ADR-011`, instead of keeping a "not migrated" placeholder. `/barcodescannertesting` moved to P4-10 by ADR-011: its stub header and marker were retagged to P4-10 (otherwise P5-01's stub-marker check could never pass).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

Addendum (approved by the human, 2026-12-13): the stub marker of `/barcodescannertesting` still named P5-01, so `mp done` could not pass, and the file sits in P4-10's Owns (todo, so `mp adopt` refuses). P5-01 added the path to its own Owns list (shared with P4-10) only to retag the header and marker to P4-10; the page stays P4-10's work.

Update: P4-10 finished first and replaced the stub, so P5-01 no longer changes the file; the extra Owns line was removed again.
