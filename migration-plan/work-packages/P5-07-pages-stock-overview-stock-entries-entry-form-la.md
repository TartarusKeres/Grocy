# P5-07 · Pages: stock overview, stock entries, entry form, location content sheet, stock settings

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P2-09](P2-09-shopping-lists.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-07](P4-07-product-card.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- The stock entry label page (`/stockentry/{entryId}/label`) moved to P2-19b (release B4). No label-printer buttons.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/locationcontentsheet/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/stockentries/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/stockentry/[entryId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/stockoverview/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/stocksettings/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/stock-overview/**`
- `web/tests/e2e/stock-overview.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-07
- `controllers/StockController.php (Overview, Stockentries, StockEntryEditForm, LocationContentSheet, StockSettings, StockEntryGrocycodeLabel)`
- `views/stockoverview.blade.php`
- `views/stockentries.blade.php`
- `views/stockentryform.blade.php`
- `views/stockentrylabel.blade.php`
- `views/locationcontentsheet.blade.php`
- `views/stocksettings.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [x] Stock overview (status filter chips: due soon/overdue/expired/below min stock, location/group filters, row actions: consume 1/all, open, add to shopping list, product card), stock entries (per entry actions incl. print label), stock entry edit form, printable stock entry label, printable location content sheet, stock settings (user settings).
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/stock-overview/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/stock-overview.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /stockoverview` -> `(app)/stockoverview/page.tsx` (legacy view `stockoverview`)
- [x] `GET /stockentries` -> `(app)/stockentries/page.tsx` (legacy view `stockentries`)
- [x] `GET /stockentry/{entryId}` -> `(app)/stockentry/[entryId]/page.tsx` (legacy view `stockentryform`)
- [x] `GET /stocksettings` -> `(app)/stocksettings/page.tsx` (legacy view `stocksettings`)
- [x] `GET /locationcontentsheet` -> `(app)/locationcontentsheet/page.tsx` (legacy view `locationcontentsheet`)
- [x] `GET /stockentry/{entryId}/label` -> `(app)/stockentry/[entryId]/label/page.tsx` (legacy view `stockentrylabel`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists** (feature code in `web/src/features/stock-overview/`):
- Pages: `/stockoverview`, `/stockentries`, `/stockentry/[entryId]`, `/locationcontentsheet`, `/stocksettings` (server pages call `server/loaders.ts`, render client components in `components/`).
- `server/loaders.ts`: `loadStockOverview(ctx)`, `loadStockEntries(ctx, sp)`, `loadStockEntryForm(ctx, id, sp)` (null for unknown ids), `loadLocationContentSheet(ctx, sp)`, `loadStockSettings(ctx)`; types in `types.ts`. Tests: `server/loaders.int.test.ts` (edge, against the SQLite oracle).
- `api.ts`: typed client wrappers `consumeProduct`, `openProduct`, `undoTransaction`, `undoBooking`, `movedOnOpenLocation`, `saveStockEntry`.
- e2e `web/tests/e2e/stock-overview.spec.ts` (6 tests: consume + undo, status chip filter, entries product filter + consume, entry form save, content sheet checkbox, settings save + quick-consume disables default amount).

**Behaviour**
- Overview: status chips (expired/overdue/due soon/below min) = legacy messages, set the Status filter; Location/Product group/Status filters client side; 13 hidden-by-default columns in the table options; row tones from the Blade conditions; inline Consume quick amount / Consume all / Open; menu as legacy (plain links), product name opens ProductCardDialog.
- Entries: consume/open/spoiled per entry with Undo (`stock/bookings/{id}/undo`), `?product=` filter, `?embedded` hides filters, Timestamp hidden by default.
- Content sheet: checkbox ticked = in stock only (legacy quirk kept), print all / one location via print CSS.

**Decision**: `p5-07-stock-overview-pages` (server-side statistics, router.refresh after bookings, plain links instead of embedded dialogs, entry form as a page with `?returnto=`, product select filter, preset "None" = -1).

**Dropped (ADR-011)**: userfields, label printing, stock entry label link, product picture column (comment marks the P2-18 slot in `components/stock-overview.tsx`).

**Tips**
- Booking pages (P5-08/09/10) can link back with `/stockentries?product=<id>`; the entry form accepts `?returnto=`.
- e2e with real login timed out in this sandbox for every spec (stock-journal too: `/login` never rendered within 30 s); the spec passes with `GROCY_DISABLE_AUTH=1`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-3d48 · Stock overview, stock entries, stock entry form, location content sheet and stock settings pages with loaders, int tests and e2e smoke tests
