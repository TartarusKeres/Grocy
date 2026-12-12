# P1-07 · Generic query engine (filter/order/limit/offset for /objects)

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | S |
| Model | sonnet |
| Effort | medium |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| Unblocks | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Parse the legacy filter syntax once and apply it either as a MongoDB filter or in memory (for computed read models).

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Only what the new UI needs for `/api/objects`: typed filters (equality, comparison, `IN`, `LIKE`), order, limit, offset. Do not parse the legacy `query[]=` string syntax.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/query/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-07
- `controllers/Api/BaseApiController.php (QueryData, FilterData, PATTERN_*)`
- `grocy.openapi.json (query parameter docs)`

## Tasks

- [ ] Parser for `query[]=<field><op><value>` with the exact legacy regexes (`PATTERN_FIELD`, `PATTERN_OPERATOR` incl. `!` negation and `§` regex, `PATTERN_VALUE` unicode classes), `order=<field>[:asc|desc]`, `limit`, `offset` (legacy: limit without offset, offset without limit = `-1`). (ADR-011: string parsing dropped; `parseOrder` and `fromLegacyAst` cover order/limit/offset)
- [x] Null semantics: value `null` (case-insensitive) on `=`/`!=` adds `OR field IS NULL`, exactly as legacy (note the legacy quirk: `!=null` also matches NULL).
- [x] Comparison semantics: SQLite compares mixed types by storage class; document and mimic for numeric vs string fields (compare numerically when the field is numeric in the model/read model column metadata).
- [x] `LIKE` is case-insensitive for ASCII only (SQLite default) - mimic.
- [x] Two executors: `toMongo(ast, schemaInfo)` and `applyInMemory(rows, ast)`; ordering of NULLs like SQLite (NULLs first on ASC).
- [x] Errors: invalid query -> same message/status as legacy (`Invalid query` / `Invalid sort order ...`, surfaced as HTTP 500 via the exception handler unless the contract tests show otherwise).

## Out of scope

- Entity exposure rules (P1-08)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Table-driven unit tests covering every operator, null handling, unicode values, invalid input, order/limit/offset combinations, both executors returning identical results.

## Notes & pitfalls

- The `§` (REGEXP) operator uses PHP `mb_ereg` (Oniguruma) in legacy; JS RegExp is close enough - document differences.

## Handoff notes

**What exists** (`web/src/server/query/`, import from `@/server/query`):

- `ObjectsQuery` = `{ conditions?, order?, limit?, offset? }`. Condition ops: `eq ne lt lte gt gte like not_like regexp` (scalar `value: string | number | null`) and `in` (array). `like` takes a raw SQL pattern (`%`, `_` wildcards); no `query[]=` string parsing (ADR-011).
- `applyInMemory(rows, query, schema?)` for computed read models; `toMongo(query, schema?)` -> `{ filter, sort, limit?, skip? }`. Field names stay legacy (`id`); the repository maps `id` -> `_id`. Add an `id` tie-breaker to the sort yourself.
- `fromLegacyAst(QueryAst)` adapts the frozen contract (for `ReadModelQueryOptions.query`): `~`/`!~` wrap `%v%`, ignored negations (`!<` ...) dropped, `null` quirk kept via `orNull`, limit/offset defaults as legacy. `parseOrder("field[:asc|desc]")` ports the `order` parsing (`Invalid sort order x`).
- `schemaInfoForTable(t)` / `schemaInfoForView(v)` give the declared SQL types that drive numeric vs text comparison. Pass them whenever the field set is known: they also reject unknown columns (`Invalid query`).
- Errors: `GrocyError("Invalid query")` / `("Invalid sort order x")` (legacy 500s). Fields must match `[A-Za-z_][A-Za-z0-9_]+`.

**Semantics (SQLite)**: NULL < number < text; text binary by code point; numeric-looking params coerced on numeric columns, otherwise text (numbers sort below any text). Columns with no declared type (computed view columns) are treated as numeric: deliberate deviation (strict SQLite would make `amount > 5` false). `LIKE` ASCII case-insensitive only. `x != v` and `<`... exclude NULL; `''` stored in numeric columns compares as text (above all numbers) in both executors. `REGEXP` runs for NULL cells as `''` (legacy user function).

**Known differences**: regex dialect is JS/PCRE, not Oniguruma. `LIKE`/`REGEXP` on numeric columns cast via `$toString` in Mongo (float formatting may differ). `limit: 0` is emulated with `$expr: false` (Mongo `limit(0)` = unlimited). No `IN` negation, no `$in` on legacy AST (contract has none).

**Tests**: `query.test.ts` (unit, 117 cases incl. both executors' shared table in `test-cases.ts`) and `query.int.test.ts` (uses a raw `MongoMemoryServer`; P1-12 may switch it to its helper) assert identical ids from both executors. Verified: `mp check --related`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-12 agent-0654 (sonnet/medium): implemented types, validation, SQLite semantics, both executors, legacy AST adapter, tests; ready for `mp done`.
