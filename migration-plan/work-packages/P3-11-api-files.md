# P3-11 · API: files

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S (< half a session) |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P2-18](P2-18-files-image-processing.md) |
| Unblocks | [P4-08](P4-08-userfields-form-display-components.md), [P5-06](P5-06-page-product-form.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md), [P5-19](P5-19-pages-equipment.md), [P8-01](P8-01-full-api-compatibility-verification.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

File upload, serving and deletion.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/files/**`
- `oracle/golden/files/**`
- `web/src/app/api/files/[group]/[fileName]/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-11
- `controllers/Api/FilesApiController.php`

## Tasks

- [ ] Upload (raw body, base64 file name in path), serve (downscaling query params `force_serve_as`, `best_fit_height`, `best_fit_width`, content types, cache headers), delete.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `PUT /api/files/{group}/{fileName}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/files/{group}/{fileName}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `DELETE /api/files/{group}/{fileName}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Binary responses verified by content type and decoded image dimensions.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
