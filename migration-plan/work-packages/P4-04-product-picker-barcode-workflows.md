# P4-04 · Product picker & barcode workflows

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-02](P4-02-form-kit-number-input.md), [P2-19a](P2-19a-grocycode-parse-format.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-04](P3-04-api-stock-reads-stock-entry.md) |
| Unblocks | [P4-10](P4-10-camera-barcode-scanner.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md), [P5-16](P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The most-used input in Grocy.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Base version: keyboard/USB-scanner input, grocycode handling, unknown barcode → create product / add barcode to existing product. **No camera button and no external-lookup flow**; P4-10 (release B4) adds both through a handover of this folder. Keep one clearly named extension point for each (for example a `barcodeSources` prop or registry).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/product-picker/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-04
- `public/viewjs/components/productpicker.js`
- `views/components/productpicker.blade.php`
- `public/viewjs/purchase.js (product picker interplay)`

## Tasks

- [x] Combobox searching name/barcodes, keyboard and USB-scanner friendly (fast typing + Enter), camera scan button, grocycode handling (product and stock entry codes).
- [x] Unknown barcode/name workflows: create product inline (dialog), external lookup (plugin) then create, add barcode to existing product, with return-to-origin behaviour (replaces legacy `?flow=...&returnto=...` iframe flows).
- [x] Emits the selected product + optional stock entry; exposes product details loading state.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] E2E-like component tests for each workflow branch.

## Handoff notes

**What exists** (`web/src/components/grocy/product-picker/`, import from `@/components/grocy/product-picker`)
- `ProductPicker<T>` (form field `product_id`, input id `product_id`): props `products` (`{id, name, barcodes?: "a,b" | string[]}`, legacy products_view rows), `label` "Product", `hint`, `required` (default true, "You have to select a product"), `prefillById`/`prefillByName` (win over `?product=`/`?product-name=`), `nextInputSelector`, `disallowAddProductWorkflows`, `disallowAllProductWorkflows`, `controller`, `onSelectionChange(selection|null)`, `barcodeSources`, `externalLookup`, `onKeyDown`.
- `ProductSelection` = `{ product_id, barcode (scanned code or null), grocycode: boolean, stock_entry_id (stock_id of grcy:p:<id>:<stock_id>) }`.
- `useProductPicker({ loadDetails = true })` → controller: `selection`, `pendingBarcode`, `error`, `details { data, isLoading, isError }` (GET stock/products/<id> of the selection), `focus(select?)`, `clear()`, `showError(text)`/`hideError()`, `beginAddBarcode`, `finishFlow()`, `savePendingBarcode(extras?)`. `useProductDetails(id)` standalone.
- Pure helpers: `match.ts` (`resolveProductCode`, `productForName`, `findProductPrefill`, `productOptions`, `barcodesOf`), `flows.ts` (`newProductUrl`, `newProductWithBarcodeUrl`, `externalLookupProductUrl`, `readPickerFlow`, `withoutFlowParams`, `FLOW`), `api.ts` (`existsAsProductOrBarcode`, `fetchProductDetails`, `addBarcodeToProduct`).
- `ProductCombobox` (controlled draft) and `WorkflowDialog` ("Create or assign product", P/B/A/E/C shortcuts).
- Tests: `match.test.ts`, `flows.test.ts`, `product-picker.test.tsx` (19: selection, scanner Enter, grocycodes, prefill, every workflow branch, extension points).

**Behaviour**
- Enter/Tab/blur commit typed text: product grocycode or barcode (exact, case-insensitive) selects with the code; exact name selects; text some name contains stays unselected; else (workflows allowed, no pending barcode) the API check: known product/barcode → "This product is not in stock" + clear, otherwise the dialog.
- P → `/product/new?flow=InplaceNewProductWithName&name=…&returnto=<here>`; A → product form, returns in the add-barcode flow; B → barcode pending in state (info line, "Barcode lookup is disabled"); E/C only with the extension points.

**Decision**: `p4-04-product-picker` (navigate to product form instead of inline dialog, add-barcode flow in state, exact barcode match, scanner Enter wins over list, extension points only, tooltip as hint).

**Tips for dependants**
- Pages (P5-07..P5-12, P5-14): `const picker = useProductPicker(); <ProductPicker products={rows} controller={picker} onSelectionChange={...} nextInputSelector="#display_amount" />`. Use `selection.barcode` to look up product_barcodes_view (amount/qu/store prefill), `selection.stock_entry_id` for consume/transfer targeting, `picker.details` for the product card/amount picker. After a successful submit call `await picker.savePendingBarcode({ qu_id, amount, shopping_location_id, note })`. Consume-style pages pass only in-stock products; "not in stock" is automatic.
- Needs a `QueryProvider` (app providers have it) and runs `next/navigation` hooks; component tests mock `next/navigation` and `./api` (see product-picker.test.tsx).
- P4-10: implement `BarcodeSource { id, Control: ComponentType<{ onScan, disabled }>, retry?: { label, start(onScan) } }` for the camera and `ExternalBarcodeLookup { name, lookup(barcode) → {id}|null }` (stock/barcodes/external-lookup/<barcode>?add=true); the picker wires buttons, dialog actions and navigation.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-04a9 · ProductPicker + useProductPicker controller: name/barcode/grocycode resolution, scanner Enter, create-or-assign workflows via product form returnto, add-barcode flow in state, camera/external-lookup extension points; 28 tests
