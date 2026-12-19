# ADD-001 · Quick scan page for back-to-back stock actions

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | B4 |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Requested by the human (2026-12-17): new page, no legacy equivalent |

## Goal

One page, `/scan`, where the household scans item after item and books each one (Purchase, Consume, Transfer, Inventory) with as few key presses as possible: scan, optionally adjust, Enter, next scan. Speed of continuous use is the design goal; every choice below serves it.

## Scope changes (ADR-011)

- No legacy page: this is a deliberate addition. Record it with `mp decide add-001-scan-page` and name it in the handoff.
- Business-logic parity still applies: bookings go through the existing stock API routes and the existing defaults helpers, so a booking from `/scan` is identical to the same booking from `/purchase`, `/consume`, `/transfer` or `/inventory`. No new API routes, no MongoDB schema change.

## Owns (exclusive write scope)

- `web/src/app/(app)/scan/page.tsx`
- `web/src/features/scan/**`
- `web/tests/e2e/scan.spec.ts`
- `web/src/components/layout/navigation.ts` (adopt from P1-13: "Scan" sidebar link)
- `web/src/components/layout/navigation.test.ts` (adopt from P1-13)
- `web/src/components/layout/nav-icons.tsx` (adopt from P1-13, only if a new icon is needed)
- `web/tests/e2e/a11y.spec.ts` (adopted from P8-05, FIX-008: ADD-001: add /scan to the axe gate)
- `web/tests/e2e/mobile-ergonomics.spec.ts` (adopted from FIX-009: ADD-001: share smallTargets() with scan.spec.ts)
- `web/tests/helpers/touch-targets.ts` (adopted from P1-12: ADD-001: share smallTargets() with scan.spec.ts)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), [architecture/ui-guidelines.md](../architecture/ui-guidelines.md)
- Handoff notes of P4-04 (product picker, WorkflowDialog, flows), P4-07 (product card), P4-10 (camera engine), P5-08 (purchase), P5-09 (consume), P5-10 (transfer/inventory), FIX-009 (phone touch targets)
- `features/consume/components/consume-form.tsx` and `features/purchase/components/purchase-page.tsx`: how scan mode, `showBookingToast` + Undo and `uiSound` are used today

## Page layout (one screen, no navigation during use)

1. **Mode bar** (top): segmented control Purchase · Consume · Transfer · Inventory, with the shortcut on each (Alt+1…4). Modes the user has no permission for (`STOCK_PURCHASE`, `STOCK_CONSUME`, `STOCK_TRANSFER`, `STOCK_INVENTORY`) are hidden. An **Auto** switch next to it (see Speed rules). Mode and Auto are remembered per device (localStorage), not per user: a pantry tablet stays in Purchase, a kitchen tablet in Consume.
2. **Scan field**: large input, always focused, camera button next to it. Accepts barcodes, grocycodes (`grcy:p:<id>[:<stock_id>]`) and product names (same resolution as ProductPicker: reuse `resolveProductCode` / `productForName`).
3. **Action panel** (appears after a scan): compact product card (name, picture, amount in stock, per-location amounts, next due date) and only the fields the mode needs, prefilled:
   - Purchase: amount, unit, best before, price, location, store. Defaults exactly as `/purchase` (barcode amount/unit/store/last price, `prefillDueDate`, `prefillPrice`, product default location).
   - Consume: amount (default `stock_default_consume_amount`, or the product's quick consume amount when that setting is on), location (`defaultLocationOf`), Spoiled toggle. Secondary button "Mark as opened" (key O).
   - Transfer: amount, From (product default location, or the only location holding stock), To (sticky: last "To" used in this session).
   - Inventory: new total amount, prefilled with the current amount and selected, so typing replaces it; best before and price for a positive difference as on `/inventory`.
   - Primary button "Book" (Enter). Esc clears the panel and returns to the scan field.
4. **Session log** (right column on desktop, collapsible list under the panel on phones): newest first; time, mode, product, amount, location, and an Undo button per row. Undone rows are struck through. Kept in sessionStorage so a round trip to the product form (unknown barcode) does not lose it. "Clear log" only clears the list, never bookings.

## Speed rules (the point of this WP)

- **Focus never leaves the scan field** except while the user edits a panel field; after every booking, Esc, error or dialog close, focus returns to the scan field and its text is cleared.
- **Scan while the panel is open**: the same product again adds 1 (or the barcode's amount) to Amount instead of resetting; a different product books nothing, discards the panel and opens the new one (no silent booking of a half-edited panel).
- **Auto on**: a scan books immediately with the defaults, no Enter needed (legacy "scan mode" behaviour, generalised to all modes but Inventory, which always needs a count). If a required value cannot be defaulted (no due date default and the product needs one, tare-weight product, Transfer without a To location, not enough stock), it does not book: the panel opens with that field focused, an error beep plays and the field is marked.
- **Auto off** (default): scan, then Enter. Two key presses per item.
- **Amount prefix**: typing `3*` before scanning (`3*4006381333931`) sets the amount for that scan. Cheap power-user shortcut known from till systems.
- **No confirm dialogs.** Every booking shows a success toast with Undo (`showBookingToast`) and a log row with Undo. Undo uses `stock/transactions/<id>/undo`.
- **Feedback without looking**: `uiSound.success` on booking, `uiSound.error` on refusal, `uiSound.barcodeScannerBeep` on a recognised scan; the scan field border flashes green/red for about 600 ms.
- **Errors stay inline**: "not in stock" in Consume, API errors, etc. show in the panel with the server's message; nothing is booked and the scan field keeps focus. In Consume, a product not in stock offers "Purchase instead" (Alt+1 switches mode and keeps the product).
- **Unknown barcode**: reuse `WorkflowDialog` (P/B/A/E/C keys). Creating a product goes to the product form with `returnto=/scan` and the barcode; on return, the page reopens the panel for that product in the current mode (Auto does not book it automatically; the user presses Enter). "Add barcode to existing product" picks the product in place and stays on `/scan`.
- **Camera on phones**: a continuous camera view inside the page (built on `startCameraScan` from the barcode-scanner engine), not the one-shot `CameraScannerDialog`. The same code is ignored for 2 s after it was read, so holding a can in front of the camera books it once.
- **Keyboard map** (shown in a small "?" popover): Alt+1…4 mode, Alt+A Auto, Enter book, Esc clear, O mark opened (Consume, when focus is not in a text field), Alt+Z undo the newest log row.

## Tasks

- [x] `mp decide add-001-scan-page` (new page with no legacy equivalent; mode and Auto stored per device; amount prefix syntax).
- [x] Page `/scan` (server load: locations, stores, units, settings, permissions; same loaders as the four booking pages where possible) and the client page in `features/scan/`.
- [x] Mode bar, Auto switch, per-device persistence, permission filtering.
- [x] Scan field: resolution (barcode, grocycode incl. stock entry, name), amount prefix, focus management, same-product increment.
- [x] Action panel per mode, reusing the defaults/body helpers in `features/purchase|consume|transfer-inventory/logic.ts`. If a helper the panel needs is private, export it via `mp adopt` of that file (owned by a done WP) rather than copying it.
- [x] Auto booking with the "cannot default, open the panel" fallback.
- [x] Session log with per-row Undo, sessionStorage persistence, Alt+Z.
- [x] Unknown barcode: WorkflowDialog + `returnto=/scan` round trip that reopens the panel.
- [x] Continuous camera view with the 2 s duplicate guard.
- [x] Sounds, field flash, keyboard map popover.
- [x] "Scan" link at the top of the Stock section in the sidebar (adopt `navigation.ts`), hidden when the user has none of the four permissions.
- [x] Unit tests for the pure parts (`features/scan/logic.ts`: prefix parsing, same-product increment, auto-book readiness per mode, log reducer).
- [x] e2e `scan.spec.ts` (see acceptance).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] e2e, desktop with keyboard only: Purchase 3 different products back to back (scan + Enter each) without touching the mouse; stock amounts on `/stockoverview` match; each produced the same stock_log rows as the equivalent `/purchase` booking (amount, price, best before, location).
- [x] e2e: Auto on, Consume: 5 scans of the same barcode book 5 consumptions; Undo on the 3rd log row restores exactly that one.
- [x] e2e: `2*<barcode>` purchases 2; same product scanned twice with the panel open shows Amount 2.
- [x] e2e: Transfer remembers To across scans; Inventory prefills the current amount.
- [x] e2e: unknown barcode → "Add as new product and prefill barcode" → save → back on `/scan` with the panel open for the new product and the log intact.
- [x] e2e at 390×844: mode bar, scan field and Book button visible without scrolling with the panel open; touch targets pass `smallTargets()` from `mobile-ergonomics.spec.ts`.
- [x] After every booking, error and Esc, `document.activeElement` is the scan field (asserted in e2e).
- [x] `a11y.spec.ts` checks extended to `/scan` (or an axe check in `scan.spec.ts`) pass.

## Notes & pitfalls

- Hardware scanners type fast and end with Enter: do not debounce typed input; resolve on Enter/Tab only (as ProductPicker does). With Auto off, the Enter that ends a scan must not also press Book: the first Enter resolves, the next books.
- Amount prefix: only `<number>*` at the very start; a barcode containing `*` without a leading number is passed through unchanged.
- Re-fetch the product card after each booking (invalidate the same query keys the booking pages invalidate) so the stock amount shown is current for the next scan of that product.
- Consume of a stock-entry grocycode (`grcy:p:<id>:<stock_id>`) consumes that entry, as `/consume` does.
- Back navigation: `/scan` is a top-level page and needs no Back link. The product-form round trip relies on `returnto`; the held back-navigation proposal (smart Cancel) would make Cancel on the product form return to `/scan` too, but this WP must not depend on it: when the user cancels, they use the sidebar or browser back and the log survives in sessionStorage.
- Not in scope: making `/scan` the entry page, batch "count everything" inventory sessions, offline queueing. Mention them in the handoff as follow-up ideas if they seem worth it.

## Handoff notes

**What exists**
- `/scan` page (`app/(app)/scan/page.tsx`): 403 without any of STOCK_PURCHASE/CONSUME/TRANSFER/INVENTORY. Client page `features/scan/components/scan-page.tsx`; panel `action-panel.tsx`, `session-log.tsx`, continuous camera `scan-camera.tsx` (restarts P4-10's `startCameraScan` after each read, 2 s same-code guard extended on every read).
- Pure logic `features/scan/logic.ts` (prefix parsing, modes/permissions, auto-book readiness, log reducer, shortcuts) and `features/scan/panel.ts` (per-mode prefill from the purchase/consume/transfer-inventory helpers, `panelBlocker`/`manualBlocker`). Bookings in `features/scan/book.ts` call the existing api helpers of the four booking pages (same routes and bodies, so identical stock_log rows).
- Storage: `features/scan/use-stored.ts` (useSyncExternalStore over local/sessionStorage). Keys `grocy.scan.mode`, `grocy.scan.auto` (device), `grocy.scan.log` (tab session).
- Server load `features/scan/server/load.ts` reuses `loadPurchasePage` plus the consume/transfer default-amount settings.
- Sidebar: "Scan" first in the Stock section (`navigation.ts`, `SCAN_PERMISSIONS`), barcode icon.
- Tests: `features/scan/logic.test.ts`; `tests/e2e/scan.spec.ts` (8 scenarios incl. axe and 390×844); `/scan` added to `a11y.spec.ts`. `smallTargets()` moved from mobile-ergonomics.spec.ts to `tests/helpers/touch-targets.ts` for reuse.

**Decisions**: `add-001-scan-page` (device storage, prefix syntax, Auto rules, Alt+O in addition to O, barcode added on return from the product form, Inventory in stock unit only, Transfer needs location tracking).

**Deviations / gaps**
- No external barcode lookup or "scan again" in the unknown-barcode dialog on /scan.
- Undo from the toast and from the log both exist; undoing the same booking twice shows the server error.
- Purchase does not send `purchased_date` (server default today), even with `show_purchased_date_on_purchase` on; no note field in the panel (barcode note is still posted).

**Tips**: the edge user's `stock_default_purchase_amount` is 0, so name scans in Purchase open with amount 0 (use `1*<code>` or a barcode with an amount in e2e). Beer `4000000000031` is a crate (20 bottles), `4000000000048` a bottle.

**Follow-up ideas (not in scope)**: /scan as entry page option, batch "count everything" inventory sessions, offline queueing, external lookup in the scan dialog.

## Work log

- 2026-12-19 · agent-a34d · Quick scan page /scan: modes, Auto, prefix, session log with Undo, unknown-barcode round trip, continuous camera, Scan sidebar link; unit + e2e tests
