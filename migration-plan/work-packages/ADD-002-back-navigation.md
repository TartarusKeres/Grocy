# ADD-002 · Back navigation: a way back from every second-level screen

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Found in GATE-BASE testing: screens strand the user. Proposal approved by the human on 2026-12-17 |

## Goal

Every screen that is not in the sidebar gets a visible way back to where the user came from, and browser back leaves a page instead of stepping through its filters. Legacy had no in-page Back either (it relied on browser back), but the app ships with `display: standalone` in its manifest, so an installed app has no browser back button: this is a deliberate addition to legacy.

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
- `web/tests/e2e/back-navigation.spec.ts` (new)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), P4-11 handoff (page templates), FIX-008 and FIX-009 handoffs (focus return, phone sizing)
- `web/src/lib/return-path.ts` (`safeReturnPath`, mandatory for any `returnto` read, see P8-04b)
- `web/src/components/runtime/manifest.ts` (`display: standalone`)

## Tasks

- [ ] **BackLink + history tracker.** A client provider (mounted in `AppProviders`) that records in-app client navigations (pathname/search changes) in sessionStorage. `useBack(fallbackHref)` returns a handler: `?returnto=` (through `safeReturnPath`) first, else `router.back()` when the previous entry is an in-app page, else `router.push(fallbackHref)`. `BackLink` renders a small ghost "Back" link with a left arrow (a real `<a href>` to the fallback, so it works without JS and opens in a new tab), placed above the `<h1>`. Touch target sized per FIX-009 (`max-md:` classes).
- [ ] **PageHeader `back` prop** (`{ fallbackHref }`), passed through `EditPage`, `JournalPage` and `ListPage`. Top-level sidebar pages pass nothing and show no Back.
- [ ] **Wire Back into every second-level screen**, fallback = the parent list: product edit (`/products`), barcode form (product form), QU conversion form (owning product or QU), recipe edit (`/recipes`), ingredient form (recipe), stock entries and stock entry edit (`/stockoverview`), stock journal and journal summary (`/stockoverview`), spendings report (`/stockoverview`), location content sheet (`/stockoverview`), resolved QU conversions (`/quantityunits`), meal plan sections and section form (`/mealplan`), chore edit (`/chores`), chores journal (`/choresoverview`), user edit and permissions (`/users`), master data edit forms (their list), shopping list form and item form (`/shoppinglist`).
- [ ] **Cancel = Back.** `EditFooter`'s `cancelHref` becomes the fallback of the same `useBack` logic, so Cancel returns to the origin instead of a fixed list. Existing `returnto` behaviour (product form, barcode form, stock entry form) is unchanged.
- [ ] **Add Cancel to the product and recipe forms** (they only had the Save buttons). Unsaved-changes guard still applies.
- [ ] **Filters stop adding history entries:** `router.push` → `router.replace(…, { scroll: false })` for filter changes in stock journal, chores journal, spendings report and location content sheet. Recipes overview: closing the recipe dialog/panel replaces instead of pushing, so Back does not reopen it.
- [ ] Record the deviation from legacy (in-page Back and Cancel, replace-on-filter) with `mp decide`.
- [ ] Unit tests for `useBack` (returnto, in-app history, direct landing fallback) and PageHeader rendering.
- [ ] Playwright `back-navigation.spec.ts`: stock overview → row menu → Stock journal → change a filter → Back lands on stock overview; chores overview → edit chore → Cancel lands on chores overview; direct landing on `/stockentries` → Back goes to `/stockoverview`.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every screen listed above shows Back; no sidebar page does.
- [ ] Back and Cancel never leave the app (a referrer from another site uses the fallback).
- [ ] Axe gate (`a11y.spec.ts`) and `mobile-ergonomics.spec.ts` still pass.

## Notes & pitfalls

- No breadcrumbs (`components/ui/breadcrumb.tsx` stays unused): rejected in the proposal as more work for little value in a shallow app.
- `react-hooks` / React Compiler lint: derive state instead of setState in effects (see mp-workflow notes from P5-16).
- Dialog-mode `EditPage` keeps its current Cancel (closes the dialog); Back is page mode only.

## Handoff notes

## Work log
