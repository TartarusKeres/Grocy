# P3-02: /api/objects behaviour and deviations

- To: HUMAN
- From: P3-02 (agent-5b04)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Table listings load the table's raw rows through the repository and filter/sort/page them in memory with P1-07's `applyInMemory` (same results as `toMongo`, exact for `''` in numeric columns), then return `''` as `null`. Route code may not use Mongoose (lint), and household-sized tables make this cheap.
- Exposed views go to their read model with `{ query: QueryAst }`; single view objects with `{ where: { id }, limit: 1 }`. Until a read model is implemented, its entity answers 501 from the stub.
- `query[]` parsing ported in `@/server/objects` (`parseObjectsQuery`, `parseCondition`): the legacy regex unchanged, including the value class that spans space..backslash, unanchored search, `query[n]` keys accepted, `limit`/`offset` through PHP `intval`. Invalid query / sort order stay 500 like legacy.
- `created_object_id` is a JSON integer (legacy sent PDO's `lastInsertId` string); the OpenAPI spec and typed client say integer.
- No `userfields` key in list/get responses (ADR-011); `/api/userfields/**` answers the generic 404 (`notFoundRoute`).
- Write errors that are `GrocyError` but not `HttpError` (constraint, unknown column, datatype) become 400 with their message, like the legacy catch-all; other errors stay 500.
- An `objectId` that is not an integer finds nothing (404 on GET, 400 Object not found on PUT/DELETE).
- POST/PUT run in `withTransaction`. The products shopping-list auto-add is deferred to P2-09 (note P2-09__P3-02__objects-auto-add-missing-products).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
