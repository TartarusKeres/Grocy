# P1-05 adopted 1 file(s)

- To: HUMAN
- From: P1-05 (agent-b72d)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Adopted: web/src/server/db/__tests__/startup.int.test.ts (from P1-04).
Reason: the index-sync test assumed products is a stub; P1-05 implements it, so use the dropped (ADR-011) batteries stub instead

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
