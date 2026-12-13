# The repository enforces affinity, NOT NULL, UNIQUE and runs model validators for CHECK

- To: HUMAN
- From: P1-04 (agent-c6e4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Writes go through the native driver, not Mongoose documents, so Mongoose casting cannot change
legacy values ('' in INTEGER columns, text in numeric columns). The repository applies SQLite
affinity and DEFAULT clauses from TABLE_SCHEMA, checks NOT NULL (only changed columns on UPDATE),
checks UNIQUE from `db/unique-constraints.ts` (extracted from the final SQLite schema: all BINARY,
NULL never conflicts, '' does), then writes. CHECK constraints are the model validators of P1-05/P1-06:
the repository runs `doc.validate()` on each written row and turns the first validator error into a
ConstraintError, ignoring CastError and `required` (SQLite semantics are checked by the repository).
Unique indexes in the models back the check against concurrent writers (E11000 is mapped).
INSERT OR REPLACE also replaces a NULL in a NOT NULL column by its default, like SQLite REPLACE.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
