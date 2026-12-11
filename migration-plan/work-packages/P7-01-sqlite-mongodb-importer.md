# P7-01 · SQLite -> MongoDB importer

| | |
|---|---|
| Phase | [7 – Data migration & operations](../phases/phase-7-data-migration-ops.md) |
| Size | L (one to two sessions - split if it grows, PROTOCOL section 8) |
| Depends on | [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-18](P2-18-files-image-processing.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md) |
| Unblocks | [P7-03](P7-03-docker-compose-backups-upgrades.md), [P7-04](P7-04-documentation-admin-developer.md), [P8-03](P8-03-performance-large-datasets.md), [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

One command moves a legacy `data/` directory to the new stack.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/scripts/import-sqlite.ts`
- `web/scripts/import/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P7-01
- `services/DatabaseMigrationService.php`
- `migration-plan/architecture/data-model.md`
- `migration-plan/decisions/ADR-002-mongodb-mongoose.md`

## Tasks

- [ ] CLI: `pnpm import:sqlite --data /path/to/legacy/data [--mongo-uri] [--dry-run] [--force]`.
- [ ] Require the legacy DB to be at the latest legacy migration (check `migrations` table; clear error telling the user to update the PHP install first).
- [ ] Import all tables with ids preserved (raw, no hooks), set counters from `sqlite_sequence`, import cache tables as-is then optionally rebuild and compare, copy `storage/` files, copy `custom_css.html`/`custom_js.html`/`settingoverrides/`/`plugins/` notes, record import metadata.
- [ ] Validation report: row counts per table, sample parity of read models vs legacy views (run SQLite views on the source DB).
- [ ] Idempotency guard: refuse non-empty target unless `--force`.

## Out of scope

- config.php conversion (P7-02)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Importing each oracle fixture and the large P8-03 dataset succeeds with a clean validation report.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
