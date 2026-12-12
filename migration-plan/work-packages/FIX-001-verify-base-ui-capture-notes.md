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

- [x] Start the runner (`dockerd`, then `oracle/legacy-runner/reset.sh demo 8111`) and load each of the 39 base routes logged in as `Demo User` / `admin`, with the browser clock fixed at the runner's instant. Compare the rendered page (sections, filters, table columns including hidden ones, row menus, dialogs, select options) with the note.
- [x] For each route, read the controller method, the view and the view JS. Correct wrong claims and add what is missing: query parameters read by the server or the JS, dialogs and confirms, what saving does, Enter handling, legacy bugs and quirks.
- [x] Resolve the two "to be checked in the runner" lines (`users.md`, `user-permissions.md`).
- [x] Make each note's Source line say what was checked on the runner.
- [x] Update the base caveat lines in "Status and caveats" of `oracle/ui-capture/README.md` (they still describe the notes as a static read).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] No "to be checked in the runner" line remains in `oracle/ui-capture/base/`.
- [x] Every base note's Source line names what was checked on the runner.
- [x] The handoff notes list the legacy bugs and quirks found, grouped by the page WP that owns the route (P1-09, P1-13, P5-01, P5-02, P5-04 to P5-12).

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

All 39 base notes in `oracle/ui-capture/base/` were checked on the `demo` runner (fixed clock) against controller, view and view JS. Every Source line names what was checked; no "to be checked" line remains; `oracle/ui-capture/README.md` caveats are updated. Flows that post data (save, undo, merge, print, stock-add workflow) were read from the JS, not run. The runner is reset (`reset.sh demo 8111`); my probes only read, except one product group save.

**Corrections to the P0-04a notes worth knowing:** `/stockoverview` reads no query parameters; `/stockjournal/summary` filters by `product_id` (not `product`); `/shoppinglistsettings`, `/usersettings` and `/stocksettings` contents differ from the old text; the product form has no tabs.

**Legacy bugs and quirks, by owner WP:**
- P1-09 / P5-01: `/logout` is a GET link (prefetch logs out), redirects `/` then `/login`. `/login` while logged in does not redirect; login never returns to the requested page. Password goes base64 in a hidden field. Enter on login works.
- P1-13: `/` redirects by `GROCY_ENTRY_PAGE` (config, per feature flag), fallback stock overview.
- P5-01: About rows PHP/SQLite/DB version have no new equivalent; 84 changelog cards, newest 5 open.
- P5-02: delete errors only reach the console (all lists); search value `all` clears the filter; user form typo `DeleteUserePictureOnSave`, picture uploads after the user saved; permission tree (ticking a parent ticks and disables children, unticking leaves them ticked, self-ADMIN confirm); "This session" deletable; user settings page has only Language.
- P5-04: product group form always posts CloseLastModal (ignores `embedded`); location and store forms post Reload when embedded; quantity unit form Enter does nothing (handler clicks `#save-quantityunit-button`, buttons only have the class); plural forms textarea/test button only for >2 plural forms; conversion form: `qu-unit` disables From, `product` adds `product_id`, no `qu-unit` posts ProductQUConversionChanged; resolved page shows only `product_id IS NULL` rows unless `?product=`.
- P5-05: `/products` `filter` values are `only_in_stock` and `only_out_of_stock` (others ignored); delete warns about removing stock and journal; merge dialog; product barcode form is dialog-only (posts ProductBarcodesChanged).
- P5-06: product form has no tabs; presets applied in create mode; "Save & return" goes to `/products?product=<id>` which the list ignores; Enter uses the `default-submit-button` class; picture uploads after save; parent with accumulated min stock disables Minimum stock amount.
- P5-07: stock overview has no query parameters, status messages from `stock/volatile`, 14 hidden columns, undo toasts; stock entries `product` param works via the picker, `location` ignored, Timestamp hidden by default; stock entry form is dialog-only and posts ShowSuccessMessage with undo; location content sheet: checkbox "Show only in stock products" is ticked by default and `include_out_of_stock` UNticks it; stock settings: quick consume disables default amount.
- P5-08 / P5-09 / P5-10: product details load in the form only with `embedded&product=` on the runner (plain `?product=` fills the name only); purchase price modes unit/total; consume location select marks the default; transfer hides the From location in To and validates max by stock; inventory amount must differ from the stock; "Transfered" spelling kept.
- P5-11: journal `months` (default 6, All = 9999) and `product` are server side, other filters client side; undo marks all rows of a correlation id; spendings report: `start_date`+`end_date`, `group-by`, `product-group`, outlabeled doughnut chart.
- P5-12: shopping list: Delete item and Clear done items have no confirm; status filter searches a hidden column; unknown `?list=` shows an empty table; list form never reads `embedded`; settings page repeats header toggles and has a calendar setting (dropped scope); item form `updateexistingproduct` posts to `stock/shoppinglist/add-product`.

**Runner tips:** start `dockerd` first, `reset.sh demo 8111` (image cached after the first build, Docker Hub may answer 429, rerun). Disabled rows do not exist in the demo data, so muted styles were read from the views.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
- 2026-12-12 agent-8aa7 (sonnet/medium): runner up, checked and rewrote 16 of 39 base notes (users, system, locations, product groups, stores), pushed; released. Next: remaining 23 notes, README caveats.
- 2026-12-12 agent-8aa7 (sonnet/medium): second session, 9 more notes (quantity units, shopping list) checked and pushed; stopped at the context budget. Next: the 14 notes above, README caveats, final grep.
- 2026-12-12 agent-8aa7 (sonnet/medium): third session, finished the remaining 14 notes and the README caveats; all 39 base notes checked on the runner; done.
