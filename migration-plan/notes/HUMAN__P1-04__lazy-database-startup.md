# Database startup runs lazily on first use per database

- To: HUMAN
- From: P1-04 (agent-c6e4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
No `instrumentation.ts` was added (no owner, and `next build` must not need MongoDB). Each database is
prepared once per process on first use by the repository or `modelFor`: connect (refuses a
non-replica-set server with a readable error), Mongo-side migrations (`_migrations`), then
`syncIndexes` of every non-stub model. `startDatabase(config)` and `checkMongo(uri)` (for P1-03's
`checkPrerequisites`) exist for an eager boot check when an owner wires one.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
