# Hooks read raw values ('' kept); services read '' as null

- To: HUMAN
- From: P1-04 (agent-c6e4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy PDO returns '' as NULL to PHP (NULL_EMPTY_STRING), but SQL inside triggers and views sees ''.
The repository therefore returns '' as null for service code (`repository`, `createRepository(ctx)`)
and raw stored values through a hook's `ctx.repository` and in the frozen NEW/OLD rows, so ported
triggers can tell '' from NULL where the SQL uses IS NULL / IFNULL. The `changes` callback of
`update()` gets the row in the same shape the handle reads. `createRepository(ctx, { raw: true })`
gives raw reads elsewhere (read models that port view SQL).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
