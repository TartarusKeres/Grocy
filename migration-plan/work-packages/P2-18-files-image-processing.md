# P2-18 · Files & image processing (+ API, merged P3-11)

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | B1 |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P4-07](P4-07-product-card.md), [P5-06](P5-06-page-product-form.md) |
| Unblocks | [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

File storage in `data/storage/<group>/` with identical naming and downscaling.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Merged scope: P3-11 (files API). Its Owns are listed below and its tasks apply, with integration tests instead of golden files.
- Pictures were left out of the base version. **Handover (PROTOCOL 5.5):** this WP also owns `web/src/components/grocy/cards/product-card/**` and `web/src/features/product-form/**`, to add picture display (product card) and picture upload/delete (product form). Equipment and battery pictures are dropped.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/files/**`

Merged from [P3-11](P3-11-api-files.md) (ADR-011):

- `web/src/app/api/files/[group]/[fileName]/route.ts`
- `web/src/components/grocy/cards/product-card/**` (handover after P4-07, ADR-011)
- `web/src/features/product-form/**` (handover after P5-06, ADR-011)
- `web/src/lib/files.ts` (adopted from nobody: shared file name/URL helpers for the files API and UI (P2-18))
- `web/src/app/api/files/[group]/[fileName]/route.int.test.ts` (adopted from nobody: test next to owned route)
- `web/tests/e2e/product-form.spec.ts` (adopted from P5-06: picture upload smoke test (P2-18 handover of product form))

## Read first

- [P3-11](P3-11-api-files.md) Goal and Tasks (merged scope)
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
