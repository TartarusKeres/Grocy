# P5-06 · Page: product form

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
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

- [ ] All product fields and tabs (parent product, QUs incl. factor hints, due days, freezing, min stock, quick consume/open amounts, nutrition, tare weight, labels, presets from user settings), picture upload/delete, barcodes sub-table, QU conversions sub-table, userfields, create-from-workflow mode used by the product picker. _(not applicable: ADR-011)_
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/product-form/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/product-form.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /product/{productId}` -> `(app)/product/[productId]/page.tsx` (legacy view `productform`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Notes & pitfalls

- Largest form in Grocy - split into `P5-06a/b` before starting if it exceeds one session (PROTOCOL section 8).

## Handoff notes

**What exists**
- Page `web/src/app/(app)/product/[productId]/page.tsx` (`new` = create mode; query `flow`, `name`, `returnto`, `closeAfterCreation`). Unknown id → 404.
- `web/src/features/product-form/`: `server/load.ts` (`loadProductFormData(ctx, id|"new")`, `parseProductId`, `toProductRow`, `readFlags`, `readPresets`, `byNameNoCase`: port of `StockController::ProductEditForm`), `values.ts` (pure: `initialValues` incl. presets, `unitsAfterStockChange`, `toRequestBody`, `redirectAfterSave`, `safeReturnPath`, `saveAction`), `components/product-form.tsx` (`ProductForm`), `components/product-sub-tables.tsx` (Barcodes, Grocycode, Product specific QU conversions), `components/form-controls.tsx` (`RadioChoiceField`, `RichTextField`), `types.ts`.
- Tests: `values.test.ts` (14), `server/load.int.test.ts` (6, edge), `components/product-form.test.tsx` (8), e2e `web/tests/e2e/product-form.spec.ts` (create + edit + axe, min stock disabled under accumulating parent).

**Behaviour**
- All fields with legacy labels/hints and feature-flag hiding; Blade hidden fallbacks posted when a feature is off; disabled inputs (parent when product is a parent, min stock under accumulating parent, tare weight unticked) not posted. Presets applied in create mode. Stock unit change moves purchase/consume/price units. Save & continue / Save & return; Enter = continue (create) / return (edit). `flow=InplaceNewProductWithName&name=…&returnto=…` prefills the name and returns with `product-name=`.
- POST/PUT `/api/objects/products`, DELETE barcode/conversion with legacy confirm texts, then `router.refresh()`.

**Decisions**: `p5-06-subforms-as-pages`, `p5-06-product-form-deviations` (no auto-save on sub-row delete, returnto same-origin only, grocycode text only until P2-19b, picture slot for P2-18, units fallback while P2-03's resolved read model is a stub, tooltips as hints).

**Notes written**: `P5-05__P5-06__product-form-barcode-links` (barcode form should honour `product` + `returnto`).

**Tips for dependants**
- P4-04 product picker "create product": navigate to `/product/new?flow=InplaceNewProductWithName&name=<text>&returnto=<current path>`; read `product-name` on return.
- P5-04's conversion form already returns to `/product/<id>` with `?product=`; links also pass `returnto`.
- e2e: the spec needs P5-01's login page (`useLogin`). Verified locally with `GROCY_DISABLE_AUTH=1` and a replica-set mongod (`GROCY_MONGODB_URI=mongodb://127.0.0.1:27019/grocy_e2e?replicaSet=rs0`). Specs using `useFixture` need `test.describe.configure({ mode: "serial" })`, else workers race on the reset (E11000).
- `quantityunitsReferenced` starts filtering by resolved conversions automatically once P2-03's read model is no longer a stub.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-baeb · Product form page (create/edit): all fields, presets, flows, barcodes/conversions tables, grocycode text; unit, loader, component and e2e tests
