# Nested transactions join the outer one; no statement-level rollback inside it

- To: HUMAN
- From: P1-04 (agent-c6e4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Every repository write runs in a transaction (its own, or the running `withTransaction`). Standalone
statements therefore roll back completely on a hook error, like SQLite RAISE(ABORT). Inside an
explicit transaction there are no savepoints: a failed statement that the caller catches keeps the
writes it made before failing, and nested `withTransaction` calls only join. Legacy services do not
continue after a failed statement, so this does not change business behaviour. The DB-changed time
(`_meta.db_changed_time`, plus a `change_count`) is bumped once after each committed transaction
that wrote, outside the transaction; `afterCommit` callbacks run after it and are dropped on
rollback or retry.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
