# P5-09 · Page: consume

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-07](P4-07-product-card.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/consume/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/consume/**`
- `web/tests/e2e/consume.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-09
- `views/consume.blade.php`
- `public/viewjs/consume.js (797 lines)`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [x] Consume / open flows, scan mode, specific stock entry selection, spoiled, recipe link, location, quick consume amount, sub-product substitution, undo toast.
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/consume/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/consume.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /consume` -> `(app)/consume/page.tsx` (legacy view `consume`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists**
- Page `web/src/app/(app)/consume/page.tsx` (Server Component) → `ConsumeForm` in `web/src/features/consume/components/consume-form.tsx` (client, BookingPage + ProductCard side card).
- Loader `features/consume/server/load.ts`: `loadConsumePageData(ctx)` (active in-stock products_view rows with barcodes, normal recipes, format options), `parseConsumeQuery(searchParams)` (`embedded`, `locationId`, `stockId`).
- Pure logic `features/consume/logic.ts`: `locationOptions`, `defaultLocationOf`, `entriesAtLocation`, `stockEntryLabel`, `amountLimits`, `canMarkOpened`, `consumeBody`, `openBody`, `removedMessage`, `openedMessage`.
- Client API `features/consume/api.ts`: `useStockLocations`, `useStockEntries` (keys `queryKeys.stock("products", id, "locations"|"entries")`), `fetchBarcodeDefaults`, `consumeProduct`, `openProduct`, `undoTransaction`.
- Tests: `logic.test.ts`, `server/load.int.test.ts` (edge oracle), e2e `web/tests/e2e/consume.spec.ts` (consume + Undo, mark as opened).

**Behaviour**: product picker (in-stock only, add-barcode flow only), amount + unit (default consume unit, quick consume amount setting), location (stock locations, "(Default location)"), spoiled, specific stock item, recipe (RECIPES flag), "Consume exact amount" for tare weight, OK / Mark as opened (STOCK_PRODUCT_OPENED_TRACKING flag, STOCK_OPEN permission), Undo toasts, "Moved to …" info, scan mode button (user setting `scan_mode_consume_enabled`, auto-submit + sounds), product grocycodes with stock id select that entry.

**Decision**: `p5-09-consume-page` (locationId/stockId without embedded, embedded hides scan mode/card, split entries listed once, small text deviations).

**Tips**
- P5-07 stock entries menu: link `/consume?product=<id>&locationId=<loc>&stockId=<stock_id>`; or render `<ConsumeForm data query onBooked>` in a dialog.
- The e2e spec logs in only without GROCY_DISABLE_AUTH; until P5-01 merges run it with `GROCY_DISABLE_AUTH=1`.
- P5-08/P5-10 can copy the init-once-per-selection pattern (wait for details, conversions, locations, entries; then set values; scan mode submits via `form.trigger()` + `requestSubmit()`).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-4dd2 · Consume page: consume/open flows, scan mode, specific stock entry, location, recipe, tare weight, undo toasts; loader + logic tests; e2e smoke
- 2026-12-14 · agent-4dd2 · Consume page: consume/open flows, scan mode, specific stock entry, location, recipe, tare weight, undo toasts; loader + logic tests; e2e smoke
