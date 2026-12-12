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

- [ ] Parser for `query[]=<field><op><value>` with the exact legacy regexes (`PATTERN_FIELD`, `PATTERN_OPERATOR` incl. `!` negation and `§` regex, `PATTERN_VALUE` unicode classes), `order=<field>[:asc|desc]`, `limit`, `offset` (legacy: limit without offset, offset without limit = `-1`).
- [ ] Null semantics: value `null` (case-insensitive) on `=`/`!=` adds `OR field IS NULL`, exactly as legacy (note the legacy quirk: `!=null` also matches NULL).
- [ ] Comparison semantics: SQLite compares mixed types by storage class; document and mimic for numeric vs string fields (compare numerically when the field is numeric in the model/read model column metadata).
- [ ] `LIKE` is case-insensitive for ASCII only (SQLite default) - mimic.
- [ ] Two executors: `toMongo(ast, schemaInfo)` and `applyInMemory(rows, ast)`; ordering of NULLs like SQLite (NULLs first on ASC).
- [ ] Errors: invalid query -> same message/status as legacy (`Invalid query` / `Invalid sort order ...`, surfaced as HTTP 500 via the exception handler unless the contract tests show otherwise).

## Out of scope

- Entity exposure rules (P1-08)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Table-driven unit tests covering every operator, null handling, unicode values, invalid input, order/limit/offset combinations, both executors returning identical results.

## Notes & pitfalls

- The `§` (REGEXP) operator uses PHP `mb_ereg` (Oniguruma) in legacy; JS RegExp is close enough - document differences.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
