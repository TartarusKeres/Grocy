# P5-12 · Pages: shopping list, list form, item form, settings

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | sonnet |
| Effort | high |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P2-09](P2-09-shopping-lists.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-07](P4-07-product-card.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No thermal printing and no inline calendar card.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/shoppinglist/[listId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/shoppinglist/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/shoppinglistitem/[itemId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/shoppinglistsettings/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/shopping-list/**`
- `web/tests/e2e/shopping-list.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-12
- `controllers/StockController.php (ShoppingList*)`
- `views/shoppinglist.blade.php`
- `views/shoppinglistform.blade.php`
- `views/shoppinglistitemform.blade.php`
- `views/shoppinglistsettings.blade.php`
- `public/viewjs/shoppinglist.js`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Multiple lists selector, items table grouped by product group, done toggling, add missing/overdue/expired, clear, print dialog (layout options, thermal), "add to stock" workflow per item, calendar sidebar option, round-up option.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/shopping-list/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/shopping-list.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /shoppinglist` -> `(app)/shoppinglist/page.tsx` (legacy view `shoppinglist`)
- [ ] `GET /shoppinglistitem/{itemId}` -> `(app)/shoppinglistitem/[itemId]/page.tsx` (legacy view `shoppinglistitemform`)
- [ ] `GET /shoppinglist/{listId}` -> `(app)/shoppinglist/[listId]/page.tsx` (legacy view `shoppinglistform`)
- [ ] `GET /shoppinglistsettings` -> `(app)/shoppinglistsettings/page.tsx` (legacy view `shoppinglistsettings`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
