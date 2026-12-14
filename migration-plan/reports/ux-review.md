# UX, accessibility and responsive review (P8-05)

**Verdict: no critical accessibility problem on any page, so P8-05's acceptance holds.** 43 of 56 pages are fully clean in all six runs. The serious findings are few and mostly small, local fixes. They go to [FIX-008](../work-packages/FIX-008-accessibility-fixes-from-ux-review.md). The biggest real-world gaps are on phones: controls are smaller than our own 40 px rule, and filters push the data below the fold. They go to [FIX-009](../work-packages/FIX-009-phone-ergonomics-touch-targets-filters.md).

Date: 2026-12-14 · Agent: P8-05 · Scope: everything merged on `nextjs-migration` up to P8-04b (all P5 pages). Translations/RTL checks are dropped by ADR-011 (English only).

## How to read this report

- **axe-core** is an automated checker for the WCAG accessibility rules. It rates each problem *critical*, *serious*, *moderate* or *minor*. *Critical* means a person using assistive technology cannot use something at all. *Serious* means it is hard for them.
- **WCAG AA** is the usual accessibility bar. For text it requires a contrast ratio of 4.5:1 against the background (3:1 for large text and UI parts).
- **Touch target**: the area you can tap. WCAG 2.2 asks for at least 24 px; our ui-guidelines ask for 40 px on phones, because the app is used one-handed in the kitchen and the store.
- **Focus**: the element that keyboard input goes to, shown by the blue ring. "Focus lost" means it jumps back to the top of the page, so a keyboard user has to tab all the way back.

## Method

| Check | How |
|---|---|
| Every page × 3 sizes × 2 themes | Playwright on the dev server with the `edge` fixture, logged in as admin. Desktop 1366×900, tablet 768×1024, phone 390×844, each in light and dark (`prefers-color-scheme`, night mode "follow system"). 56 pages (list below; dropped ADR-011 pages left out). |
| axe-core scan | `@axe-core/playwright` with tags wcag2a/aa, wcag21a/aa, wcag22aa and best-practice, on each page in each run (336 scans). Extra scans with a dialog, confirm, row menu, user menu, picker dropdown, unknown-barcode dialog and the phone drawer open. |
| Layout | Horizontal overflow at each size (page wider than the screen), touch targets under 40 px on phone, screenshots of every page on phone and desktop in both themes, reviewed by eye against `architecture/ui-guidelines.md`. |
| Keyboard-only | Tab order from page load (skip link, shell, form), focus ring visibility, Enter/Escape in pickers, dialogs, confirms and menus, focus after closing them. |
| Scanner-only | Simulated USB scanner (barcode typed fast + Enter) on purchase, consume, transfer, inventory; scan mode on purchase; unknown barcode. |
| Regression guard | New `web/tests/e2e/a11y.spec.ts`: axe on all 56 pages (desktop light, phone dark), fails on critical, lists serious as annotations. Passes (3.4 min). FIX-008 tightens it to fail on serious too. |

Not covered: a real screen reader (NVDA/VoiceOver) and a real hardware scanner. A 15-minute manual pass with VoiceOver on a phone after FIX-008 is worth doing.

## What already works well

- **No horizontal scrolling** on any page at phone width; tables turn into cards below `md` as specified.
- **Keyboard**: the first Tab reaches "Skip to content"; every control shows a visible focus ring; booking pages put focus in the product picker on load.
- **Scanner flow**: on purchase, consume, transfer and inventory a scanned barcode + Enter picks the product and moves focus to Amount; Enter books; a success toast with Undo appears and focus returns to the picker. In scan mode a scan books on its own and focus returns. An unknown barcode opens the workflow dialog with focus inside, and Escape returns to the picker.
- **Dialogs and menus**: add/edit dialogs focus their first field; row menus open on the first item, and Escape returns to the menu button; the phone drawer opens with focus inside.
- **Dark mode**: every page uses theme tokens; only one dark-only issue (A1d).
- **Tablet** shows the same results as desktop (sidebar as drawer, no overflow).

## Findings

Priority: **P1** fix before release C, **P2** should fix, **P3** nice to have.

| ID | Prio | Where | What is wrong, in plain words | Fix | WP |
|---|---|---|---|---|---|
| A1a | P1 | `/recipes` ingredients | "Not enough in stock" amber text on white is 1.9:1, hard to read for anyone in bright light. axe serious. | Use a darker amber for text (a `--warning-text` token, or `text-amber-700`/`dark:text-amber-300`); keep `warning` for dots/backgrounds. | FIX-008 |
| A1b | P1 | every delete confirm | The red "Yes/Delete" button is red text on light pink, 3.8:1. axe serious. | `destructive` button variant: solid `bg-destructive text-white` (or a darker text colour). | FIX-008 |
| A1c | P2 | `/purchase`, `/consume` | "Scan mode on/off" button: white on hard-coded green/red (on = 3.3:1), and it is the only place with non-token colours. Red for "off" also reads as an error (legacy did this). | `outline` variant for off, `success` token for on; keep `aria-pressed`. | FIX-008 |
| A1d | P2 | `/about` (dark) | Links in the footer differ from the text only by colour (2.5:1). | Underline them. | FIX-008 |
| A1e | P3 | `/mealplan`, `/product/{id}` | Day summary text in the highlighted "today" column 4.2:1; unit label in a disabled amount field 1.35:1. | Use `text-foreground/80` on the tinted column; keep the unit at normal muted colour when disabled. | FIX-008 |
| A2 | P1 | `/stockoverview`, `/choresoverview` chips; `/mealplan` cells | The status chips and meal plan cells carry an `aria-label` that **replaces** what is on screen. A voice-control user who says "click 3 products are overdue" may not hit it, and a screen reader in the meal plan reads only "Dinner 2026-01-15", not the recipes inside. axe serious. | Remove `aria-label` from the chips (visible text is already the name). Meal plan cells: drop the `aria-label`, put the section/day in `aria-describedby` or a visually hidden heading. | FIX-008 |
| A3 | P1 | confirm dialogs and edit dialogs (seen on locations, shopping list, products, chores) | **Focus is lost after closing a dialog.** After Escape or Cancel, focus jumps to the top of the page instead of back to the button that opened it. Against our rule "focus is never lost after a toast or dialog" (WCAG 2.4.3). | Remember the opener (`document.activeElement`) when `confirm()`/the dialog opens and restore it in `onCloseAutoFocus`; after a delete, focus the next row or the Add button. | FIX-008 |
| A4 | P2 | `/mealplan` | The day's "More actions" dropdown button is 20×28 px, below the WCAG 2.2 minimum of 24 px. axe serious. | Size it like the "+" button (`size-icon`). | FIX-008 |
| A5 | P2 | `/locationcontentsheet` (phone) | The wide table scrolls sideways but cannot be reached by keyboard, so it cannot be scrolled without a mouse/touch. axe serious. | `tabIndex={0}` + `role="region"` + `aria-label` on the scroll container. | FIX-008 |
| A6 | P3 | `/recipes?recipe=…` (phone/tablet), `/choretracking`, `/about?tab=changelog`, `/stockentry/{id}/label` | Headings: the recipe detail on small screens has no page heading (h1); chore tracking has an empty h3 before a chore is picked; changelog markdown skips heading levels; the label print page has no h1. | DetailPage: render the detail title as h1 on mobile; side card: no heading until selected; changelog: shift markdown headings (h2→h3, h3→h4); label page: visually hidden h1. | FIX-008 |
| A7 | P3 | `/mealplan`, `/quantityunitconversionsresolved`, `/stockreports/spendings` | Empty table header cells (corner cell, actions column, chart data table). | Add visually hidden text ("Section", "Actions", …). | FIX-008 |
| A8 | P3 | any page with a menu open | When a dropdown menu is open the sidebar is marked hidden for screen readers but still contains links (axe `aria-hidden-focus`). The menu traps focus, so keyboard users cannot reach them; this is mainly a checker complaint. | Check with VoiceOver; accept, or use `modal={false}` on menus. | FIX-008 |
| U1 | P1 | every form and list on phones | **Controls are smaller than our 40 px touch rule**: text inputs and selects are 32 px tall, buttons 36 px, the clear (×) and open (⌄) buttons inside pickers 18–20 px, checkboxes and radios 16 px. Easy to mis-tap with one hand while holding groceries. | Below `md`: inputs/selects/buttons `h-10`, icon buttons `size-10`, picker clear/open buttons 32 px hit area, checkbox/radio rows with the whole label clickable and 40 px row height. Central change in the shared components. | FIX-009 |
| U2 | P1 | `/stockoverview`, `/choresoverview`, `/products`, journals, other ListPage/OverviewPage | **On phones the filters fill the first screen**: on the stock overview the four status chips, search, three selects and "Clear filter" come first, and the first product starts at about 740 px of an 844 px screen. Legacy hides the filters behind a filter button on small screens. | FilterBar below `md`: search stays visible, the other filters fold behind a "Filter" button (with a count of active filters); status chips in one horizontally scrollable row. | FIX-009 |
| U3 | P3 | `/choresoverview` (phone) | Long chip labels wrap with the count on its own line and centred text ("2 / chores are due…"). | Solved by U2's single-row chips (left-aligned, no wrap). | FIX-009 |

None of the findings is critical, and none blocks a task outright: every flow can be done by mouse, touch, keyboard and scanner.

## Every page (axe results)

All axe findings below go to FIX-008. ☀ = light, ☾ = dark. "all" = all six runs. Every page answered 200, with no horizontal overflow at phone width.

| Page | axe (6 runs) |
|---|---|
| `/stockoverview` | serious `label-content-name-mismatch` (all) |
| `/shoppinglist` | clean |
| `/shoppinglist/1` | clean |
| `/shoppinglistitem/1` | clean |
| `/shoppinglistsettings` | clean |
| `/recipes` | serious `color-contrast` (desktop☀) |
| `/recipes?recipe=2` | moderate `page-has-heading-one` (phone☀, phone☾, tablet☀, tablet☾); serious `color-contrast` (desktop☀, phone☀, tablet☀) |
| `/recipe/2` | clean |
| `/recipe/new` | clean |
| `/recipe/1/pos/1` | clean |
| `/recipessettings` | clean |
| `/mealplan` | minor `empty-table-header` (all); serious `color-contrast` (desktop☀, phone☀); serious `label-content-name-mismatch` (all); serious `target-size` (all) |
| `/mealplansections` | clean |
| `/mealplansection/1` | clean |
| `/choresoverview` | serious `label-content-name-mismatch` (all) |
| `/choretracking` | minor `empty-heading` (desktop☀, desktop☾); moderate `heading-order` (desktop☀, desktop☾) |
| `/choresjournal` | clean |
| `/chores` | clean |
| `/chore/1` | clean |
| `/chore/new` | clean |
| `/choressettings` | clean |
| `/purchase` | clean |
| `/consume` | clean |
| `/transfer` | clean |
| `/inventory` | clean |
| `/products` | clean |
| `/product/1` | serious `color-contrast` (all) |
| `/product/new` | clean |
| `/productbarcodes/1` | clean |
| `/locations` | clean |
| `/location/2` | clean |
| `/shoppinglocations` | clean |
| `/shoppinglocation/1` | clean |
| `/productgroups` | clean |
| `/productgroup/1` | clean |
| `/quantityunits` | clean |
| `/quantityunit/2` | clean |
| `/quantityunitconversion/1` | clean |
| `/quantityunitconversionsresolved` | minor `empty-table-header` (desktop☀, desktop☾, tablet☀, tablet☾) |
| `/quantityunitpluraltesting` | clean |
| `/stockentries` | clean |
| `/stockentry/1` | clean |
| `/stockentry/1/label` | moderate `page-has-heading-one` (all) |
| `/stockjournal` | clean |
| `/stockjournal/summary` | clean |
| `/stockreports/spendings` | minor `empty-table-header` (all) |
| `/stocksettings` | clean |
| `/locationcontentsheet` | serious `scrollable-region-focusable` (phone☀, phone☾) |
| `/users` | clean |
| `/user/1` | clean |
| `/user/1/permissions` | clean |
| `/user/1/sessions` | clean |
| `/usersettings` | clean |
| `/about` | serious `link-in-text-block` (desktop☾, phone☾, tablet☾) |
| `/about?tab=changelog` | moderate `heading-order` (all); serious `link-in-text-block` (desktop☾, phone☾, tablet☾) |
| `/barcodescannertesting` | clean |

## FIX WPs

| WP | Findings | Size | Release | Status |
|---|---|---|---|---|
| [FIX-008](../work-packages/FIX-008-accessibility-fixes-from-ux-review.md) | A1–A8, tighten `a11y.spec.ts` to serious | M | C | todo |
| [FIX-009](../work-packages/FIX-009-phone-ergonomics-touch-targets-filters.md) | U1–U3 | M | C | todo (after FIX-008: shared files) |
