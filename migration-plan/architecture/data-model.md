# Data model (MongoDB)

Decision: [ADR-002](../decisions/ADR-002-mongodb-mongoose.md). Table list: [reference/db-tables.md](../reference/db-tables.md). Full legacy DDL: [reference/legacy-schema.sql](../reference/legacy-schema.sql).

## Mapping rules: SQLite → MongoDB

| SQLite | MongoDB / Mongoose | Notes |
|---|---|---|
| table `x` | collection `x` | same name, including `cache__*` |
| `id INTEGER PRIMARY KEY AUTOINCREMENT` | `_id: Number`, serialised as `id` | allocated from `_counters` (`{ _id: "<collection>", seq }`); never reused |
| INTEGER / REAL / NUMERIC | `Number` | booleans stay `0`/`1` |
| TEXT | `String` | empty string → `null` on output (legacy `NULL_EMPTY_STRING`) |
| DATE / DATETIME | `String` | `YYYY-MM-DD` or `YYYY-MM-DD HH:mm:ss`, **local time** of the server's TZ (like `datetime('now','localtime')`); `2999-12-31` = never |
| `DEFAULT (datetime('now','localtime'))` | default from `clock.nowLocalString()` | see the clock in conventions.md |
| `NOT NULL` | `required: true` | |
| `UNIQUE` / `UNIQUE … COLLATE NOCASE` | unique index; with collation `{ locale: "simple", strength: 2 }` (or `"en"`) for NOCASE | ASCII case folding like SQLite |
| `CHECK (…)` | schema validator / hook | message text must match where the API surfaces it |
| `CREATE INDEX` | schema index | |
| view | read model (ADR-004) | not a collection |
| trigger | hook (ADR-004) | not a DB feature |
| `sqlite_sequence` | `_counters` | |
| (file mtime) | `_meta` document `{ _id: "db_changed_time", value }` | bumped after each committed write |
| (legacy migration level) | `_meta` document `{ _id: "legacy_import", … }` | written by the importer (P7-01) |
| — | `_migrations` | Mongo-side migrations (P1-04) |

## Serialisation

- `toJSON` / `toObject` transform: `_id` → `id`, written first; then the legacy column order; `""` → `null`; no `__v` (`versionKey: false`).
- Read models return plain objects with the same rules.
- Numbers are written as-is. Legacy PHP may print `1.0` where JavaScript prints `1`; the contract harness compares numerically (ADR-003, accepted difference 4).

## Transactions and consistency

- MongoDB must run as a replica set. The app refuses to start otherwise (P1-04 startup check). Development: `docker run -d -p 27017:27017 mongo:8 --replSet rs0`, then `rs.initiate()`. P1-01 documents the one-liner.
- `withTransaction(fn)`: an AsyncLocalStorage-scoped session. The repository, hooks and read models automatically use the active session, so they read their own writes.
- **Write conflicts.** A transient transaction error is retried automatically (driver `withTransaction` semantics). Code must be idempotent inside the callback: no external side effects such as webhooks or file writes. Schedule those **after** commit through `ctx.afterCommit(fn)` (P1-04).

## Identity of special rows

Some legacy logic relies on fixed ids. Bootstrap (P2-21) and the importer (P7-01) must preserve them.

| Row | Meaning |
|---|---|
| `meal_plan_sections.id = -1` | internal default section; must not be deleted (hook `prevent_internal_meal_plan_section_removal`) |
| `shopping_lists.id = 1` | default shopping list |
| `locations.id = 1` | required when location tracking is disabled (8888 rule) |
| `permission_hierarchy` ids 1–30 | fixed permission tree ([reference/permissions.md](../reference/permissions.md)) |
| `users` | first user = default user for auth-less modes |

Because `_counters` must never hand out an id that is already taken, bootstrap seeds and fixtures set the counters to at least the max existing id.

## Performance notes

- Expected data sizes are small: households with up to tens of thousands of stock log rows. Correctness first. P8-03 measures with large datasets and adds indexes or caches through FIX WPs.
- Recursive resolutions (QU conversions, recipe nestings) are computed in TypeScript and kept in the legacy cache collections where legacy has one. Request-level memoisation is allowed: read models get a per-request cache map on the context.
