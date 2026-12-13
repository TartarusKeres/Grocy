# P5-05 · Pages: products list & product barcode form

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No userfield sections.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/productbarcodes/[productBarcodeId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/products/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/products/**`
- `web/tests/e2e/products.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-05
- `controllers/StockController.php (ProductsList, ProductBarcodesEditForm)`
- `views/products.blade.php`
- `views/productbarcodeform.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [x] Products list (filters: product group, show disabled/only in stock, merge and copy actions), product barcode form (QU, amount, shopping location, last price, note).
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/products/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/products.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /products` -> `(app)/products/page.tsx` (legacy view `products`)
- [x] `GET /productbarcodes/{productBarcodeId}` -> `(app)/productbarcodes/[productBarcodeId]/page.tsx` (legacy view `productbarcodeform`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists**
- `/products` → `web/src/app/(app)/products/page.tsx`, `/productbarcodes/{id|new}` → `web/src/app/(app)/productbarcodes/[productBarcodeId]/page.tsx`.
- Feature code `web/src/features/products/`: `server/load.ts` (`loadProductsList(ctx, query)` = ProductsList, `loadBarcodeFormData(ctx, id, productId)` = ProductBarcodesEditForm, `parsePageId`), `query.ts` (`parseProductsListQuery`, `productsListHref`, `safeReturnPath`, `productPictureUrl`), `api.ts` (`deleteProduct`, `copyProduct`, `mergeProducts`, `saveBarcode`), components `products-list.tsx`, `merge-products-dialog.tsx`, `barcode-form.tsx`.
- Tests: `query.test.ts`, `server/load.int.test.ts` (edge, counts/names/status filters checked with `mp sqlite`), e2e `web/tests/e2e/products.spec.ts` (filters, copy, merge, delete, barcode create/edit).

**Behaviour**
- List: Search (`all` = no search), Product group (client, `?product-group=`), Status + Show disabled (server reload via `?filter=` / `?include_disabled`), Clear filter. Columns as legacy; Location/Default store hidden by their feature flags; Grocycode and Product picture hidden by default (table options). Row actions Edit, Delete (legacy confirm text), menu Copy (→ `/product/<new id>`), Merge (dialog).
- Barcode form: Barcode + camera button, Amount + Quantity unit (ProductAmountPicker, destination = purchase unit), Store (price tracking), Note. Saves `amount = display_amount` like legacy; returns to `?returnto=` / `/product/<id>`.

**Decision**: `p5-05-products-pages` (reload filters, unknown `?filter=`, barcode page return target and product fallback, amount required).

**Notes**: `P4-07__P5-05__product-card-trigger-products-list` (wire the product card into `ProductNameCell`).

**Tips**
- Copying a product names it "Copy of <name>".
- e2e: the login page (P5-01) was not merged yet; the spec calls `useLogin` only without `GROCY_DISABLE_AUTH`. Run with `GROCY_DISABLE_AUTH=1` and an external mongod.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-9a35 · Products list (filters, copy, merge, delete) and product barcode form pages with loaders, integration and e2e tests
