# Constraint failures carry the legacy PDO text at the outermost statement

- To: HUMAN
- From: P1-04 (agent-c6e4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The legacy API shows every SQLite constraint failure, trigger RAISE included, as the PDO text
`SQLSTATE[23000]: Integrity constraint violation: 19 <msg>` (checked on the oracle: duplicate product
name, NOT NULL, CHECK, `QU conversion already exists`). Hooks and the repository throw
`ConstraintError(<msg>)` with the bare SQLite text; the outermost repository statement (not inside a
hook) rethrows it with the PDO prefix and the original as `cause` (`db/errors.ts`: `toLegacyError`,
`sqliteConstraintMessage`). UNIQUE/NOT NULL messages use the SQLite wording
(`UNIQUE constraint failed: t.a, t.b`, `NOT NULL constraint failed: t.c`); a Mongo E11000 maps to the
same UNIQUE text. Unknown columns throw `ValidationError` with the SQLite text
(`table t has no column named x`, `no such column: x`).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
