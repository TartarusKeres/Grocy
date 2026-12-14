# P5-08 · Page: purchase

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P4-03](P4-03-date-time-pickers-with-grocy-shortcuts.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-07](P4-07-product-card.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P2-09](P2-09-shopping-lists.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No external barcode lookup and no label printing.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/purchase/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/purchase/**`
- `web/tests/e2e/purchase.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-08
- `views/purchase.blade.php`
- `public/viewjs/purchase.js (795 lines)`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Scanner-first purchase flow (scan mode with auto-submit), price per unit/total, shopping location, due date with "earlier than next" warning, location, label printing option, shopping-list-to-stock workflow (`?flow=shoppinglistitemtostock&listitemid=...`), undo toast. _(not applicable: ADR-011)_
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/purchase/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/purchase.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /purchase` -> `(app)/purchase/page.tsx` (legacy view `purchase`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists**
- `/purchase` (`web/src/app/(app)/purchase/page.tsx`): server page → `loadPurchasePage(ctx, searchParams)` (`features/purchase/server/load.ts`: products_view active & own stock, stores, locations with is_freezer, active units, all resolved conversions, flags, format options, query) → `PurchasePage` (BookingPage + scan mode toggle + ProductCard).
- `PurchaseForm` (`features/purchase/components/purchase-form.tsx`): ProductPicker, ProductAmountPicker, Purchased date (setting `show_purchased_date_on_purchase`), Due date (Never overdue, earlier-than-today info), Price + Unit/Total price radio with "means … per …" hint, Store, Location, Note, OK. Props `data`, `picker`, `scanMode`, `onBooked?` (host dialogs).
- Behaviour ported: product defaults (purchase unit or stock unit for tare weight, `stock_default_purchase_amount`, last/default store, default location, last price per selected unit, default due days, freezer due days on freezer locations, default price type), barcode defaults from product_barcodes_view (amount, unit, store, last price as total, note) and barcode last_price update after saving, scan mode (beep, single unit, auto-submit or "Scan mode is on but not all required fields…" warning), shopping list flow (unit/amount prefill, auto-submit setting, list item deleted, `returnto`), add-barcode flow via `picker.savePendingBarcode`, success toast "Added … to stock" with Undo (transactions undo, "Transaction successfully undone"), "due earlier than already in stock" warning, reset + picker refocus.
- Pure logic `features/purchase/logic.ts` (+ 19 unit tests): `postedUnitPrice`, `prefillPrice`, `priceHint`, `prefillDueDate`, `successMessage`, `unitPriceLabel`, `defaultPriceType`, `isDueEarlierThanNext`, `settingBool`, `settingNumber`, `NEVER_OVERDUE`.
- API helpers `features/purchase/api.ts`: `addProductToStock`, `undoTransaction`, `fetchBarcodeDefaults`, `updateBarcodeLastPrice`, `deleteShoppingListItem`.
- e2e `web/tests/e2e/purchase.spec.ts`: picks Gouda, total price hint, OK, toast, reset/refocus, Undo; `?product=6` prefill with Never overdue.

**Decision**: `p5-08-purchase-page` (no iframes: `onBooked` replaces postMessage; route deletes the list item itself; label printing/userfields dropped; legacy toFixed rounding).

**Note**: `P5-12__P5-08__purchase-form-for-shopping-list` (how to wire "Add to stock").

**Tips**
- Consume/transfer/inventory (P5-09/P5-10) can copy the pattern: derive `current = {selection, details}` from the picker controller (no setState in effects, React Compiler lint), apply defaults once per selection object in an effect, auto-submit via `await form.trigger()` + `formRef.current.requestSubmit()` after a `setTimeout(0)` tick so the amount picker has written `amount`.
- e2e runs only with `GROCY_DISABLE_AUTH=1` until P5-01's login page is merged (with login, `useLogin` times out waiting for "Username"; stock-journal.spec.ts fails the same way).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-8223 · Purchase page: product/barcode defaults, unit/total price, due date + freezer prefill, scan mode, shopping list and add-barcode flows, undo toast; logic unit tests and Playwright smoke
