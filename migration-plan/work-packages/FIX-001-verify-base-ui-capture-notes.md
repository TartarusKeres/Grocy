# FIX-001 · Verify base UI capture notes against the runner

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
| Release | base |
| Depends on | [P0-04a](P0-04a-legacy-ui-capture-base-pages.md), [P0-04b](P0-04b-legacy-ui-capture-upgrade-pages.md) |
| Unblocks | [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P5-02](P5-02-pages-users-permissions-sessions-user-settings.md), [P5-04](P5-04-pages-locations-shopping-locations-product-group.md), [P5-05](P5-05-pages-products-list-product-barcode-form.md), [P5-06](P5-06-page-product-form.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-11](P5-11-pages-stock-journal-journal-summary-spendings-re.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P0-04a, found during the P0-04b correction pass (HUMAN decision, 2026-12-12) |

## Goal

Make every base route note in `oracle/ui-capture/base/` match the legacy app. P0-04a wrote them as a static read. The same method in P0-04b produced wrong and missing facts in about half the notes it checked.

## Owns (exclusive write scope)

- `oracle/ui-capture/base/*.md`
- `oracle/ui-capture/README.md` (handover from P0-04b, PROTOCOL 5.5)

## Read first

- `mp brief FIX-001`; handoff notes of P0-04a and P0-04b
- `oracle/ui-capture/upgrades/README.md` (how the P0-04b notes were checked) and one corrected note as the target format, e.g. `oracle/ui-capture/upgrades/chores-overview.md`
- `oracle/ui-capture/README.md` "Keyboard (all pages)"
- Per route: the controller method (`mp php <Controller>::<Method>`), `views/<view>.blade.php`, `public/viewjs/<view>.js` (view names in `mp ref ui-routes`)

## Tasks

- [ ] Start the runner (`dockerd`, then `oracle/legacy-runner/reset.sh demo 8111`) and load each of the 39 base routes logged in as `Demo User` / `admin`, with the browser clock fixed at the runner's instant. Compare the rendered page (sections, filters, table columns including hidden ones, row menus, dialogs, select options) with the note.
- [ ] For each route, read the controller method, the view and the view JS. Correct wrong claims and add what is missing: query parameters read by the server or the JS, dialogs and confirms, what saving does, Enter handling, legacy bugs and quirks.
- [ ] Resolve the two "to be checked in the runner" lines (`users.md`, `user-permissions.md`).
- [ ] Make each note's Source line say what was checked on the runner.
- [ ] Update the base caveat lines in "Status and caveats" of `oracle/ui-capture/README.md` (they still describe the notes as a static read).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] No "to be checked in the runner" line remains in `oracle/ui-capture/base/`.
- [ ] Every base note's Source line names what was checked on the runner.
- [ ] The handoff notes list the legacy bugs and quirks found, grouped by the page WP that owns the route (P1-09, P1-13, P5-01, P5-02, P5-04 to P5-12).

## Notes & pitfalls

- UI routes need a logged-in session. The API key header only works under `/api`; without a session, UI routes redirect to `/login`.
- Pin the browser clock to 2026-01-15 12:00 UTC (Playwright `page.clock.setFixedTime`, as in `upgrades/capture-fixed-clock.ts`). Otherwise relative times and dates computed in the browser are wrong.
- Saving a form changes the runner data. Run `reset.sh demo 8111` again before checks that depend on it.
- Keep throwaway scripts in your scratchpad; scripts are not in Owns. What worked in P0-04b: one Playwright script that logs in, visits a list of routes and prints each page's headings, buttons, labels, inputs, select options, table headers (marking hidden ones), dropdown items and modal ids.
- `dockerd` must be started in the sandbox first; the local PHP (8.3) is too old for the runner's local mode.
- The demo runner has the label printer feature off. Routes and buttons dropped by ADR-011 stay out, or are named as dropped.
- Do not edit `oracle/ui-capture/base/screens/`; they were retaken on 2026-12-12 with a fixed clock.
- 39 notes may not fit in one session. If not, split per PROTOCOL 8.1, for example stock pages / master data pages / users and system pages.

## Handoff notes

Partial, released after 25 of 39 notes (two sessions, agent-8aa7, sonnet/medium). Work is on branch `wp/FIX-001-verify-base-ui-capture` (pushed); claim again and continue there.

**Done and checked on the runner (Source line updated):** users, user, user-permissions, user-sessions, user-settings, about, login, logout, root, stock-settings, locations, location, productgroups, productgroup, shopping-locations, shopping-location, quantityunit, quantityunits, quantityunit-conversion, quantityunit-conversions-resolved, quantityunit-plural-testing, shoppinglist, shoppinglist-form, shoppinglist-settings, shoppinglistitem.

**Still to do (14):** consume, inventory, location-content-sheet, product-barcode, product, products, purchase, stockentries, stockentry, stockjournal-summary, stockjournal, stockoverview, stockreports-spendings, transfer. Then: "Status and caveats" in `oracle/ui-capture/README.md`, the final grep for "to be checked", and the grouped quirk list below. Suggested split: A = stock overview/entries/entry/journal/summary/spendings/location sheet (7); B = purchase, consume, transfer, inventory (4); C = product, products, product-barcode (3). Probe data for A is in the P0-04a dump approach (see runner tips); stockoverview grep targets: `status-filter-message`, `stock/volatile`, row menu items in `views/stockoverview.blade.php` lines 195-330.

**Runner tips:** `dockerd` in background, then `reset.sh demo 8111` (build ~10 min; Docker Hub may answer 429 once, just rerun). Throwaway scripts in the scratchpad: `dump.js` (all routes: headings, buttons, labels, inputs, tables, modals) and `probe.js` (login + clock, then runs a module). Do not reuse `/user/1` clicks: the fixed header overlaps inputs, use `evaluate`.

**Legacy bugs and quirks found so far (by owner WP):**
- P1-09 / P5-01: `/logout` is a plain GET (prefetch logs out) and redirects to `/` then `/login`. `/login` while logged in does not redirect. Login does not return to the requested page (always `/` entry page). Password is sent base64 in a hidden field. Enter on the login inputs works (fires the button click).
- P1-13: `/` entry page comes from `GROCY_ENTRY_PAGE` (config), per feature flag; falls back to stock overview.
- P5-01: About page rows (PHP, SQLite, DB version) have no equivalent in the new stack; changelog has 84 cards, newest 5 open.
- P5-02: delete errors only reach the console (no toast); `all` search clears the filter (all lists); user form: typo `DeleteUserePictureOnSave` keeps the delete-picture flag after choosing a new file, picture uploads after the user saves; permission tree: ticking a parent ticks and disables children, unticking leaves them ticked; ADMIN self-untick confirm; "This session" can be deleted without guard; the user settings page has only a Language select, `checked` on `<option>` is a no-op.
- P5-04: product group form always posts CloseLastModal (ignores `embedded`, does nothing as a plain page); location and store forms post Reload when `embedded`, else go to the list. Demo data has no disabled rows, so the muted style was read from the view only.
- P5-04: quantity unit form: Enter does nothing (handler clicks `#save-quantityunit-button`, buttons only have the class); the plural forms textarea and test button exist only for languages with more than 2 plural forms; conversion form with `qu-unit` disables From, with `product` adds `product_id`; resolved page shows only `product_id IS NULL` rows unless `?product=`.
- P5-12: shopping list: Delete item and Clear done items have no confirm; Add this item to stock is disabled for note-only items; the status filter searches a hidden column; an unknown `?list=` shows an empty table; the list form never reads `embedded`; the settings page repeats the header toggles at the top; the calendar setting belongs to dropped scope.
- P5-07: stock settings: defaults for consume amount are disabled when "quick consume amount" is ticked; the opened-tracking preset is feature-flagged.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
2026-12-12 agent-8aa7 (sonnet/medium): runner up, checked and rewrote 16 of 39 base notes (users, system, locations, product groups, stores), pushed; released. Next: remaining 23 notes, README caveats.
2026-12-12 agent-8aa7 (sonnet/medium): second session, 9 more notes (quantity units, shopping list) checked and pushed; stopped at the context budget. Next: the 14 notes above, README caveats, final grep.
