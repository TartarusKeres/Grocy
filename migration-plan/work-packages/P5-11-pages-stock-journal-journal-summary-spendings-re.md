# P5-11 · Pages: stock journal, journal summary, spendings report

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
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

- [ ] Journal with filters (product, transaction type, location, user, date range) and undo, summary, spendings report with date range and grouping (product/product group) chart.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/stock-journal/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/stock-journal.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /stockjournal` -> `(app)/stockjournal/page.tsx` (legacy view `stockjournal`)
- [ ] `GET /stockjournal/summary` -> `(app)/stockjournal/summary/page.tsx` (legacy view `stockjournalsummary`)
- [ ] `GET /stockreports/spendings` -> `(app)/stockreports/spendings/page.tsx` (legacy view `stockreportspendings`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
