# P5-06 · Page: product form

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | sonnet |
| Effort | high |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P4-05](P4-05-entity-pickers-location-shopping-location-recipe.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-09](P4-09-charts-rich-text.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P2-18](P2-18-files-image-processing.md), [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No picture upload/delete (P2-18, release B1, adds it by handover), no userfields, no external barcode lookup (release B4).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/product/[productId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/product-form/**`
- `web/tests/e2e/product-form.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-06
- `controllers/StockController.php (ProductEditForm)`
- `views/productform.blade.php (958 lines)`
- `public/viewjs/productform.js`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] All product fields and tabs (parent product, QUs incl. factor hints, due days, freezing, min stock, quick consume/open amounts, nutrition, tare weight, labels, presets from user settings), picture upload/delete, barcodes sub-table, QU conversions sub-table, userfields, create-from-workflow mode used by the product picker.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/product-form/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/product-form.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /product/{productId}` -> `(app)/product/[productId]/page.tsx` (legacy view `productform`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Notes & pitfalls

- Largest form in Grocy - split into `P5-06a/b` before starting if it exceeds one session (PROTOCOL section 8).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
