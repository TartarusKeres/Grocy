# ADR-002: MongoDB + Mongoose data layer with a legacy-compatible data model

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session; the user chose MongoDB + Mongoose)
- Affects WPs: P1-04, P1-05, P1-06, P1-12, all of Phase 2, P7-01

## Context

Legacy data lives in one SQLite file (`data/grocy.db`) with 36 tables, 45 views and 58 triggers. The user chose MongoDB with Mongoose. The REST API must stay fully compatible (ADR-003). Its JSON is the legacy rows themselves, with integer ids, snake_case columns, 0/1 booleans and `YYYY-MM-DD HH:MM:SS` strings.

## Decision

1. **One collection per legacy table, same name.** Fields keep the same names and the same order. `toJSON` emits them in legacy column order.
2. **Integer ids.** `_id` is the legacy integer `id`, exposed as `id`. New ids come from a `_counters` collection with AUTOINCREMENT semantics: ids are never reused. The importer sets each counter from `sqlite_sequence`.
3. **Types follow the legacy storage classes, not "nicer" Mongo types:**
   - INTEGER and REAL become `Number`;
   - booleans stay numeric `0/1`;
   - dates and datetimes stay **strings** in the legacy local-time format (`YYYY-MM-DD`, `YYYY-MM-DD HH:mm:ss`);
   - `2999-12-31` keeps its meaning of "never overdue";
   - free text stays `String`.
4. **Empty strings become null on output.** Legacy PDO uses `ATTR_ORACLE_NULLS = NULL_EMPTY_STRING`, so the API never returns `""`. The repository and serialisers must do the same.
5. **Transactions are required.** MongoDB must run as a replica set; a single node is fine. Every service operation that writes more than one document runs in `withTransaction`.
6. **Single write path.** All writes go through the repository (P1-04), which runs the hooks (ADR-004) and bumps the DB-changed time. ESLint forbids importing Mongoose models outside `src/server/db/**`, `src/server/readmodels/**` and `src/server/hooks/**`.
7. **Files stay on disk** in `data/storage/<group>/`, not in GridFS. The legacy storage directory can then be copied as-is.
8. **Demo and prerelease modes** use one database per locale (`grocy_<locale>`), like the legacy per-locale DB files.
9. **Mongo-side schema evolution** uses numbered TypeScript migrations under `src/server/db/migrations/` (P1-04). The legacy SQL migrations are not replayed in MongoDB. The importer requires a legacy DB that is fully migrated.

## Consequences

- Each SQL view and trigger must be re-implemented and verified. This is the bulk of Phase 2.
- **Accepted divergence:** SQLite silently stores a wrong-typed value (for example text in an INTEGER column). Mongoose casting rejects it with a validation error. Contract tests document the observable difference.
- Cross-collection consistency depends on transactions and hooks. Code must not write directly through models.
- The DB-changed time can no longer come from the file mtime. It becomes an explicit document (P1-04).

## Alternatives considered

- **ObjectId keys plus a numeric `id` field:** duplicates identity and makes every lookup and join slower and noisier.
- **Embedding related tables as documents** (for example recipe positions inside recipes): breaks the generic `/api/objects/<table>` contract and the 1:1 porting of views and triggers.
