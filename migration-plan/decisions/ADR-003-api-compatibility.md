# ADR-003: Full REST API compatibility, verified by golden-file contract tests

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session)
- Affects WPs: P0-01, P0-03, P1-07, P1-08, P1-09, all of Phase 3, P8-01

## Context

Many third-party clients call `/api/*`: Home Assistant, mobile apps, Barcode Buddy, scripts. `grocy.openapi.json` documents the API, but the real contract is the behaviour of the PHP code.

## Decision

"Compatible" means all of the following are identical for every one of the 89 operations in [reference/api-endpoints.md](../reference/api-endpoints.md):

- paths and methods;
- path and query parameters, including the generic `query[]`, `order`, `limit` and `offset` syntax (P1-07);
- request body handling: content type rules and HTML sanitisation;
- status codes, including 204 for empty responses;
- JSON response shapes: field names, nesting, types and `null` handling;
- error bodies (`{"error_message": …}`);
- authentication: session cookies, the `GROCY-API-KEY` header or query parameter, and the iCal `secret`;
- CORS headers and `OPTIONS` handling;
- `Cache-Control` where legacy sets it;
- content types of binary responses.

**Verification:** the legacy app runs as an oracle with a frozen clock (P0-01). Scenarios are recorded against it into golden files and replayed against Next.js (P0-03, P1-12). Each Phase 3 WP owns the scenarios for its operations. P3-12 adds the full entity and permission matrices. P8-01 adds call sequences taken from real third-party clients.

**The spec file:** `grocy.openapi.json` stays at the repository root and is the source of truth until cutover. It is read at runtime for the entity exposure enums and served at `/api/openapi/specification`. It is not edited without an accepted ADR.

## Accepted differences

Only the human adds entries here, after a note from an agent.

| # | Difference | Reason |
|---|---|---|
| 1 | Content of `error_details` (stack trace, file, line) | Implementation-specific; no client depends on it. |
| 2 | `/api/system/info`: PHP and SQLite version values become Node and MongoDB version values; the field names stay | The runtime changed. |
| 3 | Writing a wrong-typed value returns 400 instead of being stored | Mongoose casting (ADR-002). |
| 4 | Number formatting in JSON (`1.0` vs `1`) | Semantically equal; the comparison is numeric. |

## Consequences

- No "improvements" to the API during the migration. Improvements become new endpoints later, outside this plan.
- Every legacy ordering quirk matters. Where the legacy SQL has no `ORDER BY`, the new code sorts by `_id` ascending, matching SQLite's typical rowid order, and the scenarios confirm it.
