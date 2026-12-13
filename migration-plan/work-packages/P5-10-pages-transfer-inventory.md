# P5-10 · Pages: transfer & inventory

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P4-03](P4-03-date-time-pickers-with-grocy-shortcuts.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-07](P4-07-product-card.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/inventory/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/transfer/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/transfer-inventory/**`
- `web/tests/e2e/transfer-inventory.spec.ts`
- `web/src/components/grocy/product-amount-picker/product-amount-picker.tsx` (adopted from P4-06: add notEqual pass-through for the inventory amount (legacy data-not-equal))

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-10
- `views/transfer.blade.php`
- `public/viewjs/transfer.js`
- `views/inventory.blade.php`
- `public/viewjs/inventory.js`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [x] Transfer (from/to location, specific entry, freezer handling hints), inventory (new amount, due date/price/location for added stock, difference preview).
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/transfer-inventory/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/transfer-inventory.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /transfer` -> `(app)/transfer/page.tsx` (legacy view `transfer`)
- [x] `GET /inventory` -> `(app)/inventory/page.tsx` (legacy view `inventory`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists** (`web/src/features/transfer-inventory/`):
- Pages `(app)/transfer/page.tsx` and `(app)/inventory/page.tsx` (server: `server/load.ts` `loadTransferData`/`loadInventoryData`, ports of StockController::Transfer/Inventory) render client forms `components/transfer-form.tsx` and `components/inventory-form.tsx` in a `BookingPage` with the P4-07 `ProductCard`.
- `api.ts`: `transferProduct`, `inventoryProduct` (answer the transaction id), `undoTransaction`, `useStockLocations(id)`, `useStockEntries(id)`, `fetchBarcodePrefill(barcode)` (product_barcodes_view amount/qu_id/note).
- `logic.ts` (pure, `logic.test.ts`): `fromLocationOptions` (marks "(Default location)", default preselect), `toLocationOptions`, `stockEntryLabel`, `entriesAt`, `transferMax`, `transferMessage`, `freezerHints` (Frozen/Thawed/"This product shouldn't be frozen"), `inventoryChange` (add/remove preview, tare aware), `defaultDueDate`, `inventoryPricePrefill`/`inventoryPostedPrice`/`inventoryPriceHint`, `inventoryMessage`.
- Tests: `logic.test.ts`, `server/load.int.test.ts` (edge), e2e `web/tests/e2e/transfer-inventory.spec.ts` (transfer Bread Pantry→Freezer; inventory Yogurt 3→5 + Undo).

**Behaviour**: transfer rejects tare-weight products with the legacy picker error; To hides From; "Use a specific stock item" enables the entry select (entries of the From location); `stockId`/grocycode preselect entry + location; `locationId` preselects From. Inventory prefills stock amount, last price, last store, default location, due date from default_best_before_days; amount may not equal the current stock; due date/location required only when stock is added. Both: Undo via stock/transactions/{id}/undo, add-barcode flow saved after the booking, product card refreshed.

**Adopted**: `product-amount-picker.tsx` (P4-06): new `notEqual` prop.

**Decision**: `p5-10-transfer-inventory-ui` (embedded ignored, unit-aware transfer max, formatted amounts, no userfields/labels).

**Tips for P5-08/P5-09** (purchase/consume): copy the form structure (picker → details → one-shot prefill effect keyed by product+barcode, `buildQuOptions` for the selected factor, `showBookingToast` with `undoneMessage: "Transaction successfully undone"`, `form.reset` + `picker.clear()`). e2e runs with `GROCY_DISABLE_AUTH=1` until P5-01's login page is merged (spec calls `useLogin` only without it).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-1b98 · Transfer and inventory pages (forms, prefills, undo, freezer hints, change preview), loaders, logic tests, e2e smoke
- 2026-12-13 · agent-1b98 · Transfer and inventory pages (forms, prefills, undo, freezer hints, change preview), loaders, logic tests, e2e smoke
