# P5-11 · Pages: stock journal, journal summary, spendings report

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P4-09](P4-09-charts-rich-text.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/stockjournal/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/stockjournal/summary/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/stockreports/spendings/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/stock-journal/**`
- `web/tests/e2e/stock-journal.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-11
- `controllers/StockController.php (Journal, JournalSummary)`
- `controllers/StockReportsController.php`
- `views/stockjournal.blade.php`
- `views/stockjournalsummary.blade.php`
- `views/stockreportspendings.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [x] Journal with filters (product, transaction type, location, user, date range) and undo, summary, spendings report with date range and grouping (product/product group) chart.
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/stock-journal/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/stock-journal.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /stockjournal` -> `(app)/stockjournal/page.tsx` (legacy view `stockjournal`)
- [x] `GET /stockjournal/summary` -> `(app)/stockjournal/summary/page.tsx` (legacy view `stockjournalsummary`)
- [x] `GET /stockreports/spendings` -> `(app)/stockreports/spendings/page.tsx` (legacy view `stockreportspendings`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists**
- Pages: `(app)/stockjournal/page.tsx`, `(app)/stockjournal/summary/page.tsx`, `(app)/stockreports/spendings/page.tsx` (Server Components: `getPageRequestContext` + loader + client component).
- `web/src/features/stock-journal/`: `server/loaders.ts` (`loadStockJournal`, `loadJournalSummary`, `loadSpendings`; take ctx + searchParams, wrap P2-06's `getStockJournal`/`getStockJournalSummary`/`getSpendingsReport` and format amounts/timeago on the server), `components/stock-journal.tsx`, `components/journal-summary.tsx`, `components/spendings-report.tsx`, `transaction-types.ts` (`TRANSACTION_TYPE_LABELS`, `transactionTypeLabel`, `TRANSACTION_TYPE_OPTIONS`), `date-ranges.ts` (legacy daterangepicker presets, `monthRange`), `types.ts`.
- Tests: `server/loaders.int.test.ts` (edge, compared with SQL on the sqlite oracle), `date-ranges.test.ts`, e2e `web/tests/e2e/stock-journal.spec.ts` (4 tests: journal + product filter + undo, type filter, summary, spendings + group by).

**Query parameters (legacy)**
- `/stockjournal`: `months` (default 6, 9999 = All), `product`, `embedded` (hides the summary link and product filter). Type/location/user/search are client side.
- `/stockjournal/summary`: `product_id`, `user_id`, `transaction_type` (server filters), `embedded`.
- `/stockreports/spendings`: `start_date`+`end_date`, `group-by` (product|productgroup|store), `product-group` (id|ungrouped|all).

**Decision**: `p5-11-stock-journal-pages` (value-based client filters, undo refreshes from the server, row menu links are full pages, no Product overview card yet, spendings date range = preset select + From/To pickers + Apply).

**Tips**
- Stock overview / stock entries (product dialogs) can link `/stockjournal?embedded&product=<id>` and `/stockjournal/summary?embedded&product_id=<id>`.
- Edge bookings are all from 2026-01-15: e2e must use `?months=9999`. The chart has its own sr-only table: select the data table with `getByRole("table", { name: "Spendings", exact: true })`.
- e2e ran with `GROCY_DISABLE_AUTH=1` (login page still a stub on this base); the spec calls `useLogin` when auth is on.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-21c6 · Stock journal (filters, undo), journal summary and spendings report (grouping, date range, doughnut chart) pages with loader int tests and e2e smoke tests
