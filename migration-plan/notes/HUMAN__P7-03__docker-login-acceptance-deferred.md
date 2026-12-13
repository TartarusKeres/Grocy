# P7-03 acceptance: compose serves the app; login and legacy import are not testable yet

- To: HUMAN
- From: P7-03 (agent-778d)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
`docker compose up` on a clean host was verified: Mongo replica set initiates via its healthcheck, the app becomes healthy, / redirects to /stockoverview (200), static assets serve, base-path build (/grocy) works. Login cannot be verified because P1-09/P5-01 are still todo. The "import a legacy data dir" criterion is overridden by the WP's ADR-011 scope change (no upgrade path from the PHP app); P7-01 can add an `import` command to docker/entrypoint.sh later if needed.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
