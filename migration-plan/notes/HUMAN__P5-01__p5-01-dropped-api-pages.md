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
