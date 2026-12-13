# Chores: views in TypeScript with SQLite date semantics; service deviations

- To: HUMAN
- From: P2-13 (agent-ac71)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- The five chore views are computed in TypeScript (`services/chores/views.ts`) on raw stored values, with a port of SQLite's DATETIME/STRFTIME/JULIANDAY (`services/chores/sqlite-date.ts`: integer-ms arithmetic, month/year day overflow, truncated seconds, NULL/invalid input gives NULL). Verified against the fixture snapshots and against the legacy view SQL on ~900 generated chores (every period type, rollover, date-only, month ends, leap days, undone rows).
- Legacy quirks kept: weekly chores use the latest log row including undone ones; GetChoreDetails looks up last_done_by without the skipped filter; daily chores with a date-only start_date get NULL.
- trackChore and undoChoreExecution run in one transaction (legacy did not); trackChore rolls back the product consumption if a later step fails.
- Random assignment with no assigned users gives null (legacy array_rand throws a PHP ValueError). The RNG is injectable (`options.random`).
- who-least-did-first ties go to the lowest user id (view order), matching the oracle.
- Errors: NotFoundError for "does not exist" messages, ValidationError for skip/merge-id rules, GrocyError for the stock shortage; all with the legacy text.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
