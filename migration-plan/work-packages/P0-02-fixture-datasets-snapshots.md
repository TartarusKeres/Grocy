# P0-02 · Fixture datasets & snapshots

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | L (one to two sessions - split if it grows, PROTOCOL section 8) |
| Depends on | [P0-01](P0-01-legacy-runner-php-app-deterministic-clock.md) |
| Unblocks | [P0-04](P0-04-legacy-ui-capture-screenshots-behaviour-notes.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Deterministic legacy datasets plus machine-readable snapshots (every table and every view) that Phase 1/2 tests use as ground truth without running PHP.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/fixtures/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P0-02
- `services/DemoDataGeneratorService.php`
- `.devtools/data_generation_scripts/*`
- `migration-plan/reference/db-views.md`
- `migration-plan/reference/legacy-schema.sql`

## Tasks

- [ ] Create fixtures under `oracle/fixtures/<name>/`: `empty` (fresh install after all migrations, default seed rows only), `demo` (legacy demo data generated in `dev` mode at the frozen instant, locale `en`), `edge` (hand-crafted via the legacy API: nested recipes 3 levels deep, parent/child products with cumulated min stock, product-specific and default QU conversions incl. chains, all userfield types on several entities, multiple shopping lists, chores of every period type and assignment type, batteries/tasks due/overdue, opened/frozen/spoiled stock, price history, undone bookings).
- [ ] For each fixture commit: `grocy.db` (SQLite file), `storage/` (uploaded files, if any), `dump/<table>.json` (all rows, column order preserved, values as PDO would return them: integers/floats native, **empty strings converted to null** like `PDO::NULL_EMPTY_STRING`), `views/<view>.json` (output of `SELECT * FROM <view>` for all 45 views evaluated at the frozen instant for user id 1).
- [ ] Write the exporter as a script in `oracle/fixtures/_build/` (Python or Node) that registers the same SQLite functions as `services/DatabaseService.php` (`regexp`, `grocy_user_setting` reading user 1 settings with defaults from `config-dist.php`, `ceil`) and runs under the frozen clock (libfaketime) so `now`-dependent views are reproducible.
- [ ] Write `oracle/fixtures/README.md` describing each fixture, the frozen instant, the timezone and how to regenerate.

## Out of scope

- Golden API responses (P3 WPs record those via P0-03).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] All 3 fixtures with `grocy.db`, `dump/*.json` for all 36 tables and `views/*.json` for all 45 views.
- [ ] Regeneration is a single documented command and is deterministic (byte-identical output on re-run).

## Notes & pitfalls

- Keep fixtures small enough for fast tests (demo fixture is the largest; target < 5 MB total).
- Large-dataset performance fixtures are P8-03, not here.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
