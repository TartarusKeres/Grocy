# P7-04a adopted 1 file(s)

- To: HUMAN
- From: P7-04a (agent-98d2)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Adopted: web/Dockerfile (from P7-03).
Reason: Docker build broke after FIX-002 added prebuild gen:api (reads ../grocy.openapi.json, outside the build context); build stage runs next build directly, generated types are committed

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
