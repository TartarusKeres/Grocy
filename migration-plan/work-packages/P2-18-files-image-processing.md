# P2-18 · Files & image processing

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M (about one session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P3-11](P3-11-api-files.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P6-03](P6-03-demo-mode-demo-data-generator.md), [P7-01](P7-01-sqlite-mongodb-importer.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

File storage in `data/storage/<group>/` with identical naming and downscaling.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/files/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-18
- `services/FilesService.php`
- `controllers/Api/FilesApiController.php`
- `helpers/extensions.php (IsValidFileName)`

## Tasks

- [ ] Path resolution per group (incl. demo per-locale suffix), file name validation (base64-encoded names in API path), save/delete/serve, image downscaling with `sharp` (`force_serve_as=picture`, `best_fit_height`, `best_fit_width`, cached downscaled copies with the legacy naming scheme).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Path traversal impossible (tests).

## Notes & pitfalls

- Keep files on disk (not GridFS) so the legacy `data/storage` can be copied as-is (ADR-002).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
