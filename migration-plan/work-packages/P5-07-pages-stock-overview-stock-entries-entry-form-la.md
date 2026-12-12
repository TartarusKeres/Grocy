# P5-07 · Pages: stock overview, stock entries, entry form, location content sheet, stock settings

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | sonnet |
| Effort | high |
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

- [ ] Stock overview (status filter chips: due soon/overdue/expired/below min stock, location/group filters, row actions: consume 1/all, open, add to shopping list, product card), stock entries (per entry actions incl. print label), stock entry edit form, printable stock entry label, printable location content sheet, stock settings (user settings).
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/stock-overview/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/stock-overview.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /stockoverview` -> `(app)/stockoverview/page.tsx` (legacy view `stockoverview`)
- [ ] `GET /stockentries` -> `(app)/stockentries/page.tsx` (legacy view `stockentries`)
- [ ] `GET /stockentry/{entryId}` -> `(app)/stockentry/[entryId]/page.tsx` (legacy view `stockentryform`)
- [ ] `GET /stocksettings` -> `(app)/stocksettings/page.tsx` (legacy view `stocksettings`)
- [ ] `GET /locationcontentsheet` -> `(app)/locationcontentsheet/page.tsx` (legacy view `locationcontentsheet`)
- [ ] `GET /stockentry/{entryId}/label` -> `(app)/stockentry/[entryId]/label/page.tsx` (legacy view `stockentrylabel`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
