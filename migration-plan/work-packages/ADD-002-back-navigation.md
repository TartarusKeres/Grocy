# ADD-002 · Back navigation and stock page links: a way back from every second-level screen

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Found in GATE-BASE testing: screens strand the user. Proposal approved by the human on 2026-12-17; stock page links (sidebar, row actions, cross-links) added by the human on 2026-12-19 |

## Goal

Every screen that is not in the sidebar gets a visible way back to where the user came from, and browser back leaves a page instead of stepping through its filters. Legacy had no in-page Back either (it relied on browser back), but the app ships with `display: standalone` in its manifest, so an installed app has no browser back button: this is a deliberate addition to legacy.

Second goal (added 2026-12-19): Stock entries and the Stock journal are easy to find and easy to move between. The human got lost reaching them, because today they hide behind two header buttons on the stock overview and items 8 and 9 of each row's "…" menu. They get sidebar entries, clear per-product actions on stock overview rows, and one shared switcher that links Stock overview, Stock entries, Stock journal and Journal summary to each other, carrying the selected product along.

## Owns (exclusive write scope)

- `web/src/components/grocy/navigation/**` (new: `BackLink`, in-app history tracker, `useBack()`)
- `web/src/components/grocy/page-templates/page-header.tsx`
- `web/src/components/grocy/page-templates/edit-page.tsx`
- `web/src/components/grocy/page-templates/journal-page.tsx`
- `web/src/components/grocy/page-templates/list-page.tsx`
- `web/src/components/grocy/page-templates/page-templates.test.tsx`
- `web/src/components/grocy/page-templates/edit-page.test.tsx`
- `web/src/components/providers/app-providers.tsx`
- `web/src/features/chores/components/chore-form.tsx`
- `web/src/features/chores/components/chores-journal.tsx`
- `web/src/features/master-data/components/simple-entity-form.tsx`
- `web/src/features/master-data/components/quantity-unit-form.tsx`
- `web/src/features/master-data/components/qu-conversion-form.tsx`
- `web/src/features/master-data/components/qu-conversions-resolved.tsx`
- `web/src/features/meal-plan/components/section-form.tsx`
- `web/src/features/meal-plan/components/sections-list.tsx`
- `web/src/features/product-form/components/product-form.tsx`
- `web/src/features/products/components/barcode-form.tsx`
- `web/src/features/recipe-form/components/recipe-form.tsx`
- `web/src/features/recipe-form/components/ingredient-form.tsx`
- `web/src/features/recipes/components/recipes-overview.tsx`
- `web/src/features/shopping-list/components/item-form.tsx`
- `web/src/features/shopping-list/components/shopping-list-form.tsx`
- `web/src/features/stock-journal/components/stock-journal.tsx`
- `web/src/features/stock-journal/components/journal-summary.tsx`
- `web/src/features/stock-journal/components/spendings-report.tsx`
- `web/src/features/stock-overview/components/location-content-sheet.tsx`
- `web/src/features/stock-overview/components/stock-entries.tsx`
- `web/src/features/stock-overview/components/stock-entry-form.tsx`
- `web/src/features/users/user-form.tsx`
- `web/src/features/users/permissions-editor.tsx`
- `web/src/features/stock-overview/components/stock-overview.tsx` (adopt: header buttons, row actions)
- `web/src/components/layout/navigation.ts`, `web/src/components/layout/navigation.test.ts`, `web/src/components/layout/nav-icons.tsx` (adopt from P1-13: sidebar entries)
- `web/tests/e2e/back-navigation.spec.ts` (new)
- `web/tests/e2e/stock-pages-nav.spec.ts` (new)
- `web/src/components/layout/navigation.test.ts` (adopted from P1-13, ADD-001: ADD-002: sidebar entries, stock page switcher, row actions)
- `web/src/components/layout/nav-icons.tsx` (adopted from P1-13, ADD-001: ADD-002: sidebar entries, stock page switcher, row actions)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), P4-11 handoff (page templates), FIX-008 and FIX-009 handoffs (focus return, phone sizing)
- `web/src/lib/return-path.ts` (`safeReturnPath`, mandatory for any `returnto` read, see P8-04b)
- `web/src/components/runtime/manifest.ts` (`display: standalone`)

## Tasks

- [ ] **BackLink + history tracker.** A client provider (mounted in `AppProviders`) that records in-app client navigations (pathname/search changes) in sessionStorage. `useBack(fallbackHref)` returns a handler: `?returnto=` (through `safeReturnPath`) first, else `router.back()` when the previous entry is an in-app page, else `router.push(fallbackHref)`. `BackLink` renders a small ghost "Back" link with a left arrow (a real `<a href>` to the fallback, so it works without JS and opens in a new tab), placed above the `<h1>`. Touch target sized per FIX-009 (`max-md:` classes).
- [x] **PageHeader `back` prop** (`{ fallbackHref }`), passed through `EditPage`, `JournalPage` and `ListPage`. Top-level sidebar pages pass nothing and show no Back.
- [x] **Wire Back into every second-level screen**, fallback = the parent list: product edit (`/products`), barcode form (product form), QU conversion form (owning product or QU), recipe edit (`/recipes`), ingredient form (recipe), stock entry edit (`/stockentries`), spendings report (`/stockoverview`), location content sheet (`/stockoverview`), resolved QU conversions (`/quantityunits`), meal plan sections and section form (`/mealplan`), chore edit (`/chores`), chores journal (`/choresoverview`), user edit and permissions (`/users`), master data edit forms (their list), shopping list form and item form (`/shoppinglist`).
- [x] **Cancel = Back.** `EditFooter`'s `cancelHref` becomes the fallback of the same `useBack` logic, so Cancel returns to the origin instead of a fixed list. Existing `returnto` behaviour (product form, barcode form, stock entry form) is unchanged.
- [x] **Add Cancel to the product and recipe forms** (they only had the Save buttons). Unsaved-changes guard still applies.
- [x] **Filters stop adding history entries:** `router.push` → `router.replace(…, { scroll: false })` for filter changes in stock journal, chores journal, spendings report and location content sheet. Recipes overview: closing the recipe dialog/panel replaces instead of pushing, so Back does not reopen it.
- [x] Record the deviation from legacy (in-page Back and Cancel, replace-on-filter) with `mp decide`.
- [x] **Sidebar entries.** In the Stock section, right after "Stock overview": "Stock entries" (`/stockentries`) and "Stock journal" (`/stockjournal`, `match: ["/stockjournal/summary"]`), each with its own icon (add names to `NavIconName` and `nav-icons.tsx`, e.g. lucide `Boxes` and `History`). Same gate as Stock overview (`STOCK` flag). Stock entries, Stock journal and Journal summary therefore count as sidebar pages: they show the switcher below, not Back (filters on them still switch to replace). Extend `navigation.test.ts`.
- [ ] **Stock page switcher** (`navigation/stock-pages-nav.tsx`, `StockPagesNav`). A row of tabs, placed under the page title of all four pages: Stock overview · Stock entries · Stock journal · Journal summary, current page marked (`aria-current="page"`), real `<a href>` links. It carries the product along: when the current page has a product filter, the other tabs link with it (`/stockentries?product=N`, `/stockjournal?product=N`, `/stockjournal/summary?product_id=N`; Stock overview links plain, since it has no product filter). Plain links (push), so each switch is one history entry and Back returns to the previous stock page. Horizontally scrollable on phones, touch targets per FIX-009. Not shown when a page is embedded (`data.embedded`, the dialog mode).
- [x] **Replace the old header buttons with the switcher:** stock overview's "Journal" and "Stock entries" buttons and the stock journal's "Journal summary" button go away (the switcher covers them). Reports menu stays.
- [x] **Per-product actions on stock overview rows.** "Stock entries" and "Stock journal" move to the top of the row menu, right after the quick consume/open actions and before Purchase, and become `inline` icon buttons on desktop (labels "Stock entries for <product>" and "Stock journal for <product>" for screen readers). The product card dialog keeps its existing links. Same for the stock entries rows ("Stock journal" at the top) and stock journal rows ("Stock entries" at the top), so every row can jump to the same product on the other page.
- [x] Record the stock navigation additions (sidebar entries, switcher, row order) with `mp decide`.
- [x] Unit tests for `StockPagesNav` (current tab, product carried, `product_id` on summary, hidden when embedded).
- [x] Playwright `stock-pages-nav.spec.ts`: sidebar → Stock entries; filter a product → switcher to Stock journal keeps the product → switcher to Journal summary keeps it → switcher to Stock overview; stock overview row → Stock journal lands filtered to that product.
- [x] Unit tests for `useBack` (returnto, in-app history, direct landing fallback) and PageHeader rendering.
- [x] Playwright `back-navigation.spec.ts`: stock overview → row menu → Stock journal → change a filter → browser back lands on stock overview (filters replaced); chores overview → edit chore → Cancel lands on chores overview; direct landing on `/stockentry/<id>` (edit) → Back goes to `/stockentries`.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every screen listed above shows Back; no sidebar page does.
- [x] From any of Stock overview, Stock entries, Stock journal and Journal summary, each of the others is one tap away, with the product filter kept.
- [x] Stock entries and Stock journal are in the sidebar and highlight when active.
- [x] Back and Cancel never leave the app (a referrer from another site uses the fallback).
- [x] Axe gate (`a11y.spec.ts`) and `mobile-ergonomics.spec.ts` still pass.

## Notes & pitfalls

- No breadcrumbs (`components/ui/breadcrumb.tsx` stays unused): rejected in the proposal as more work for little value in a shallow app.
- `react-hooks` / React Compiler lint: derive state instead of setState in effects (see mp-workflow notes from P5-16).
- Dialog-mode `EditPage` keeps its current Cancel (closes the dialog); Back is page mode only.

## Handoff notes

**What exists**
- `web/src/components/grocy/navigation/`: `history.ts` (in-app history index in `history.state`, `installHistoryTracker`, `canGoBackInApp`), `history-tracker.tsx` (mounted in `AppProviders`), `use-back.ts` (`useBack(fallbackHref)`: safe `?returnto=` > `router.back()` when the previous entry is in-app > `router.push(fallback)`), `back-link.tsx` (`BackLink`, `BackAnchor`: real `<a href={fallback}>`, plain clicks go back), `stock-pages-nav.tsx` (`StockPagesNav`, `stockPageHref`).
- `PageHeader`/`EditPage`/`ListPage`/`JournalPage` take `back={{ fallbackHref }}`; sidebar pages pass nothing.
- `EditFooter cancelHref` is now the fallback of the same Back logic (page mode). Product and recipe forms got Cancel (`/products`, `/recipes`).
- Back wired on every second-level screen listed in the WP; stock entry edit falls back to its `returnTo`.
- Filters (stock journal, chores journal, spendings, location content sheet) and closing a recipe use `router.replace(…, { scroll: false })`.
- Sidebar: Stock entries (`match: /stockentry`) and Stock journal under Stock (`navigation.ts`, icons Layers/History).
- Switcher on Stock overview (above the status chips), Stock entries, Stock journal, Journal summary (top of `filters`), hidden when embedded; carries the product (`product`, summary `product_id`, summary also reads `?product_id=`). Old header buttons removed.
- Row actions: overview rows lead with inline "Stock entries of X"/"Stock journal of X"; entries rows "Stock journal of X"; journal rows "Stock entries of X".

**Decisions**: add-002-history-index, add-002-stock-pages-nav.

**Tips**
- Component tests rendering `PageHeader` with `back`, or `EditFooter` with `cancelHref`, need `vi.mock("next/navigation", …)` (useRouter).
- e2e clicking Cancel/Back must wait for hydration (e.g. the form's initial focus) or the click is lost.
- Tests that set `history.state` after the tracker is installed: use `History.prototype.replaceState.call(...)` (the wrapper keeps the current index).

## Work log

- 2026-12-19 · agent-afe7 · Back link + Cancel=Back on second-level screens, filters replace, stock pages switcher, sidebar entries, per-product row actions
