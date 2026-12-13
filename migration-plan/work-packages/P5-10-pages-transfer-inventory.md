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

- [ ] Transfer (from/to location, specific entry, freezer handling hints), inventory (new amount, due date/price/location for added stock, difference preview).
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/transfer-inventory/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/transfer-inventory.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /transfer` -> `(app)/transfer/page.tsx` (legacy view `transfer`)
- [ ] `GET /inventory` -> `(app)/inventory/page.tsx` (legacy view `inventory`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
