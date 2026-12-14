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

- [ ] Path resolution per group (incl. demo per-locale suffix), file name validation (base64-encoded names in API path), save/delete/serve, image downscaling with `sharp` (`force_serve_as=picture`, `best_fit_height`, `best_fit_width`, cached downscaled copies with the legacy naming scheme). _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Path traversal impossible (tests).

## Notes & pitfalls

- Keep files on disk (not GridFS) so the legacy `data/storage` can be copied as-is (ADR-002).

## Handoff notes

**What exists**
- `web/src/server/services/files/` (barrel `@/server/services/files`, port of FilesService + FilesApiController helpers): `storagePath(ctx)`, `requireFileGroup`, `decodeFileName` (base64 path segment, IsValidFileName), `getFilePath` (creates the group folder, path stays inside it), `saveFile` (raw stream, never overwrites), `deleteFile` (also `<name>__downscaledto*` for images), `downscaleImage` / `downscaledSize` (gumlet sizing, legacy cache names, sharp), `resolveServedFile(ctx, group, name, searchParams)`, `fileContentType` / `sniffContentType`, `bestFitParam`.
- `web/src/app/api/files/[group]/[fileName]/route.ts`: PUT (raw body) / GET (`force_serve_as=picture`, `best_fit_height`, `best_fit_width`, `<b64>_<b64 download name>`, cache header, nosniff, sandbox CSP for html/svg) / DELETE. 24 integration tests in `route.int.test.ts` against the edge storage (sizes and names checked on the oracle), unit tests in `storage.test.ts`.
- `web/src/lib/files.ts` (isomorphic): `FILE_GROUPS`, `isFileGroup`, `isValidFileName`, `encodeFileName` (UTF-8 base64), `fileUrl(group, name, { picture: { width?, height? } | true })`, `cleanFileName`, `randomString`, `uploadFileName`.
- Product card: picture (`best_fit_width=400`, alt "Picture of <name>") between spoil rate and price history; `ProductDetails.product.picture_file_name`, view `pictureUrl`.
- Product form: `features/product-form/picture.ts` (`PictureState`, `planPictureSave`, `uploadProductPicture`, `deleteProductPicture`), `components/product-picture.tsx` (`ProductPicture`), `ProductRow.picture_file_name` ('' read as null). Save flow like productform.js: delete first, POST/PUT with `picture_file_name`, then upload.
- e2e `tests/e2e/product-form.spec.ts`: new "uploads, shows and deletes a product picture"; `useLogin` now only when `GROCY_DISABLE_AUTH` is unset (login page still a P5-01 stub on nextjs-migration). Passed 3/3 with `GROCY_DISABLE_AUTH=1 GROCY_DATAPATH=/tmp/x`.

**Decisions**: `p2-18-files-api` (errors/status as the oracle, content-type sniffing, nosniff + sandbox CSP), `p2-18-downscale-bounds` (gumlet sizes; height-only bound and sizes < 1 no longer crash; sharp encoder; EXIF orientation), `p2-18-product-picture-ui`.

**Deviations**: no demo-mode storage suffix (ADR-011); downscaled bytes differ from GD (sizes match); replacing a product picture keeps the old file, like legacy.

**Tips for dependants**
- Recipe pictures (P5 recipes pages), user pictures/files: `fileUrl("recipepictures", name, { picture: { width: 400 } })` for display; upload with `fetch(fileUrl(group, name), { method: "PUT", body: file })`, name via `uploadFileName(file.name)`; DELETE the same URL.
- `<img loading="lazy">` below the fold does not load in Playwright until scrolled into view.
- Server code that writes into storage (e.g. barcode-lookup picture download) can use `getFilePath(ctx, group, name)`.
- The rich-text editor has a "Picture" button: in e2e select the file input with `input[type=file]`, not `getByLabel("Picture")`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-0cd5 · Files service (storage, gumlet-parity downscaling with sharp, content-type sniffing), files API PUT/GET/DELETE with integration tests, product card picture, product form picture upload/delete with e2e
