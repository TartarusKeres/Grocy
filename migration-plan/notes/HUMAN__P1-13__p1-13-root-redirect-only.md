# / only redirects to the ENTRY_PAGE; no migration or demo-data step

- To: HUMAN
- From: P1-13 (agent-ec4b)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy `SystemController::Root` also ran DB migrations and, in dev/demo/prerelease, demo data generation. MongoDB has no schema migrations (ADR-002), demo mode is dropped (ADR-011) and first-run bootstrap belongs to P2-21. Entry pages dropped by ADR-011 (tasks, batteries, equipment, calendar) fall to `/about`, as legacy does for a disabled feature.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
