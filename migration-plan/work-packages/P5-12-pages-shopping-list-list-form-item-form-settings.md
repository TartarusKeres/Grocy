# P5-12 · Pages: shopping list, list form, item form, settings

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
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

- [ ] Multiple lists selector, items table grouped by product group, done toggling, add missing/overdue/expired, clear, print dialog (layout options, thermal), "add to stock" workflow per item, calendar sidebar option, round-up option. _(not applicable: ADR-011)_
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/shopping-list/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/shopping-list.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /shoppinglist` -> `(app)/shoppinglist/page.tsx` (legacy view `shoppinglist`)
- [x] `GET /shoppinglistitem/{itemId}` -> `(app)/shoppinglistitem/[itemId]/page.tsx` (legacy view `shoppinglistitemform`)
- [x] `GET /shoppinglist/{listId}` -> `(app)/shoppinglist/[listId]/page.tsx` (legacy view `shoppinglistform`)
- [x] `GET /shoppinglistsettings` -> `(app)/shoppinglistsettings/page.tsx` (legacy view `shoppinglistsettings`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists**
- Pages: `/shoppinglist` (`?list=`, default 1), `/shoppinglist/{id|new}` (list form), `/shoppinglistitem/{id|new}` (`?list`, `?amount`, `?product`, `?product-name`, `?updateexistingproduct`, picker barcode flow), `/shoppinglistsettings`.
- Feature code `web/src/features/shopping-list/`: `server/loaders.ts` (`loadShoppingListPage`, `loadShoppingLists`, `loadShoppingList`, `loadItemFormData`, `parseSelectedListId`, `parseListArgument`), `api.ts` (typed client writes: objects, clear, copy, add-missing/overdue/expired, add-product), `view-model.ts` (Blade amount conversion + round-up, status filter, `purchaseUrl`), components `shopping-list-page.tsx`, `item-form.tsx` (`ShoppingListItemEditPage`, `ShoppingListItemDialog`), `shopping-list-form.tsx`, `print.tsx`, `stock-add-workflow.tsx` (`PurchaseStep` slot), `settings-form.tsx`.
- Tests: `server/loaders.int.test.ts` (demo: 5 items, $15.82 total, 2 below min, like the runner), `view-model.test.ts`, e2e `web/tests/e2e/shopping-list.spec.ts` (5 smoke tests, demo fixture).

**Behaviour**
- Table grouped by product group by default (DataTable `defaultGroupBy`), hidden status column feeds the Status select; below-min rows `STATUS_ROW_CLASS.info`, done rows muted + struck through. Product name opens `ProductCardDialog`.
- Row actions: done toggle, edit (dialog), delete (no confirm), add to stock (STOCK flag; disabled for note items). Clear list confirms, Clear done items does not. Notes = list description via `RichTextEditor` with Save/Clear.
- Print dialog stores `shopping_list_print_*` user settings, prints a print-only view (table/list, grouping, header with timestamp, notes).

**Decision**: `p5-12-shopping-list-pages` (purchase slot, barcode text, settings without header toggles/calendar, refresh instead of in-place restyle).

**Tips for dependants**
- P5-08: see note `shopping-list-to-stock`: handle `flow=shoppinglistitemtostock` + `listitemid` + `returnto`, or fill `PurchaseStep`.
- P5-07 (stock overview "Add to shopping list"): reuse `ShoppingListItemDialog` with `loadItemFormData(ctx, "new")`, `query={{ productId, list }}` and `announce` for the legacy success toast.
- e2e needs `GROCY_DISABLE_AUTH=1` until P5-01's login page is merged (or `useLogin` after).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-657b · Shopping list pages: list (grouped table, done/edit/delete/add-to-stock rows, filters, list actions, stock actions, notes, print), list form, item form, settings; loader int + view-model + e2e tests
- 2026-12-14 · agent-657b · Shopping list pages: list (grouped table, done/edit/delete/add-to-stock rows, filters, list actions, stock actions, notes, print), list form, item form, settings; loader int + view-model + e2e tests
