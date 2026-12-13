# P7-04a adopted 1 file(s)

- To: HUMAN
- From: P7-04a (agent-98d2)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Adopted: web/docker/healthcheck.mjs (from P7-03).
Reason: With reverse-proxy auth every request without the auth header answers 500, so the container never became healthy (Traefik then drops it); found while verifying the deploy guide

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
