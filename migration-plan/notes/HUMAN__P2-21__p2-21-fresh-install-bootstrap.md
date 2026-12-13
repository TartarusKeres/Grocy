# Fresh-install bootstrap at server start via instrumentation.ts

- To: HUMAN
- From: P2-21 (agent-267a)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Bootstrap runs from Next.js instrumentation register() (adopted unowned src/instrumentation.ts; Node runtime only, skipped in the production build phase), not inside the lazy ensureDatabase path, so test databases stay empty. startApp() logs and swallows a database error so the server still starts (P1-04 lazy startup then reports it per request) and next build never needs MongoDB.
Seeding writes the empty fixture's rows natively (no hooks), keeping its ids and sqlite_sequence counters (locations 2, quantity_units 2/3 with seq 3, shopping list 1, permission_hierarchy 1-30, user 1 admin/admin argon2id with ADMIN, meal plan section -1 with name ''). api_keys is not seeded (dropped). GROCY_HTTP_USER (config.php) is not supported.
Idempotence: a _meta document {_id: "bootstrap"} is written on the first start; a database that already holds a row in any bootstrap table is marked but never seeded, and a marked database is never seeded again (even if emptied later). The 8888 rule (location 1 "Default" when location tracking is disabled) runs on every start, through the repository.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
