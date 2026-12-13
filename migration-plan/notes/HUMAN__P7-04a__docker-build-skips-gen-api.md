# Docker build runs next build directly (skips prebuild gen:api)

- To: HUMAN
- From: P7-04a (agent-98d2)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
FIX-002 added "prebuild": "pnpm gen:api", which reads ../grocy.openapi.json, outside the web/ build context, so docker build failed. The Dockerfile build stage now runs `pnpm exec next build`; src/generated/openapi.d.ts is committed and CI checks it is up to date.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
