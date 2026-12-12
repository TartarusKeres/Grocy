# Legacy UI capture

Behavioural and visual reference of the legacy pages that the UI agents rebuild: base-version routes (P0-04a) and upgrade-release routes B1–B5 (P0-04b).
Built from the legacy Blade views and view JS in `views/` and `public/viewjs/`, plus the controller route table.

## Contents

- `base/<route-slug>.md`: one note per base-version route (max ~60 lines each). Visible sections, actions, query parameters, dialogs.
- `base/screens/`: desktop screenshots (1440 px, PNG) for the eight pages listed in P0-04a: stockoverview, purchase, consume, transfer, inventory, shoppinglist, product (`product_1.png`, product id 1), products.
  Captured from the runner with the `demo` fixture (`reset.sh demo 8111`), logged in as `Demo User` / `admin`, with the browser clock fixed at the runner's instant (2026-01-15 12:00 UTC, retaken after P0-04b). Three files (stockoverview, product_1, products) were over 150 KB, so they were reduced to a 128-colour palette with Pillow `quantize`; the others are plain captures.
- `capture.ts`: reusable Playwright capture script (route list as input) for P0-04b.
- `upgrades/<route-slug>.md`: one note per upgrade-release route (P0-04b), same format; index in [Upgrade routes](#upgrade-routes-b1b5-p0-04b) below.
- `upgrades/screens/`: desktop screenshots for recipes overview, recipe form (recipe 1), meal plan and chores overview, taken with a fixed browser clock. How to reproduce: [upgrades/README.md](upgrades/README.md).

## Reproduce

```bash
oracle/legacy-runner/reset.sh demo 8111
ORACLE_USER="Demo User" ORACLE_PASSWORD=admin node --experimental-strip-types oracle/ui-capture/upgrades/capture-fixed-clock.ts oracle/ui-capture/base/screens /stockoverview /purchase /consume /transfer /inventory /shoppinglist /product/1 /products
```

`capture-fixed-clock.ts` is `capture.ts` plus a browser clock pinned to `ORACLE_NOW`. With `capture.ts` the browser uses the real date while the runner's clock is frozen, so relative times ("a year ago") and other dates computed in the browser come out wrong.

The `_fresh` runner has no products, so screenshots from it are empty. The script defaults to `admin`, which only exists in the `empty` and `edge`-style fixtures; the `demo` fixture uses `Demo User`.

## Status and caveats

- Base notes were first written as a static read (P0-04a) and then checked page by page on the `demo` runner with the browser clock fixed (FIX-001): controller method, Blade view, view JS, rendered sections, filters, table columns (including hidden ones), row buttons and menus, query parameters and dialogs. Each note's Source line says what was checked. Flows that post data (save, undo, merge, print, stock-add workflow) were read from the JS and not run, unless the note says otherwise. Facts that differ from the P0-04a notes are corrected, for example `/stockoverview` reads no query parameters and `/stockjournal/summary` filters by `product_id`.
- Legacy bugs and quirks found are listed in the FIX-001 handoff notes by owner WP and in each note.
- Routes whose owner WP is in an upgrade release (B1–B5) are under `upgrades/` (P0-04b, index below).
- Use `upgrades/capture-fixed-clock.ts` for new captures (see Reproduce).
- Routes dropped by ADR-011 (userfields, user entities, batteries, tasks, equipment, calendar, API docs, API keys) are excluded.

## Keyboard (all pages)

Checked by P0-04b in `public/js/` and `public/viewjs/components/`, and on the runner:
- There are no app-wide shortcut keys. The one global key handler is Escape, which closes the last open dialog (also from inside an iframe dialog, via `CloseLastModal`).
- Most forms submit on Enter in an input. Some legacy handlers are broken; the route notes say where.
- Date pickers (`components/datetimepicker.js`) accept shorthands: `x` (never, 2999-12-31), `+3d` / `-1m` / `+1y`, `MMDD`, `YYYYMMDD`, and the arrow keys (with or without Shift) step the date; an arrow key in an empty field sets today.
- Number pickers step with the Up and Down arrow keys.

## Index

| Route | Note |
|---|---|
| `/about` | [about.md](base/about.md) |
| `/consume` | [consume.md](base/consume.md) |
| `/inventory` | [inventory.md](base/inventory.md) |
| `/locationcontentsheet` | [location-content-sheet.md](base/location-content-sheet.md) |
| `/location/{locationId}` | [location.md](base/location.md) |
| `/locations` | [locations.md](base/locations.md) |
| `/login` | [login.md](base/login.md) |
| `/logout` | [logout.md](base/logout.md) |
| `/productbarcodes/{productBarcodeId}` | [product-barcode.md](base/product-barcode.md) |
| `/product/{productId}` | [product.md](base/product.md) |
| `/productgroup/{productGroupId}` | [productgroup.md](base/productgroup.md) |
| `/productgroups` | [productgroups.md](base/productgroups.md) |
| `/products` | [products.md](base/products.md) |
| `/purchase` | [purchase.md](base/purchase.md) |
| `/quantityunitconversion/{quConversionId}` | [quantityunit-conversion.md](base/quantityunit-conversion.md) |
| `/quantityunitconversionsresolved` | [quantityunit-conversions-resolved.md](base/quantityunit-conversions-resolved.md) |
| `/quantityunitpluraltesting` | [quantityunit-plural-testing.md](base/quantityunit-plural-testing.md) |
| `/quantityunit/{quantityunitId}` | [quantityunit.md](base/quantityunit.md) |
| `/quantityunits` | [quantityunits.md](base/quantityunits.md) |
| `/` | [root.md](base/root.md) |
| `/shoppinglocation/{shoppingLocationId}` | [shopping-location.md](base/shopping-location.md) |
| `/shoppinglocations` | [shopping-locations.md](base/shopping-locations.md) |
| `/shoppinglist/{listId}` | [shoppinglist-form.md](base/shoppinglist-form.md) |
| `/shoppinglistsettings` | [shoppinglist-settings.md](base/shoppinglist-settings.md) |
| `/shoppinglist` | [shoppinglist.md](base/shoppinglist.md) |
| `/shoppinglistitem/{itemId}` | [shoppinglistitem.md](base/shoppinglistitem.md) |
| `/stocksettings` | [stock-settings.md](base/stock-settings.md) |
| `/stockentries` | [stockentries.md](base/stockentries.md) |
| `/stockentry/{entryId}` | [stockentry.md](base/stockentry.md) |
| `/stockjournal/summary` | [stockjournal-summary.md](base/stockjournal-summary.md) |
| `/stockjournal` | [stockjournal.md](base/stockjournal.md) |
| `/stockoverview` | [stockoverview.md](base/stockoverview.md) |
| `/stockreports/spendings` | [stockreports-spendings.md](base/stockreports-spendings.md) |
| `/transfer` | [transfer.md](base/transfer.md) |
| `/user/{userId}/permissions` | [user-permissions.md](base/user-permissions.md) |
| `/user/{userId}/sessions` | [user-sessions.md](base/user-sessions.md) |
| `/usersettings` | [user-settings.md](base/user-settings.md) |
| `/user/{userId}` | [user.md](base/user.md) |
| `/users` | [users.md](base/users.md) |

## Upgrade routes (B1–B5, P0-04b)

Dropped routes (batteries, tasks, equipment, calendar; ADR-011) are excluded. Release is the owner WP's release.

| Route | Release | Owner | Note |
|---|---|---|---|
| `/recipes` | B2 | P5-13 | [recipes.md](upgrades/recipes.md) |
| `/recipe/{recipeId}` | B2 | P5-14 | [recipe.md](upgrades/recipe.md) |
| `/recipe/{recipeId}/pos/{recipePosId}` | B2 | P5-14 | [recipe-pos.md](upgrades/recipe-pos.md) |
| `/recipessettings` | B2 | P5-14 | [recipes-settings.md](upgrades/recipes-settings.md) |
| `/mealplan` | B2 | P5-15 | [mealplan.md](upgrades/mealplan.md) |
| `/mealplansections` | B2 | P5-15 | [mealplan-sections.md](upgrades/mealplan-sections.md) |
| `/mealplansection/{sectionId}` | B2 | P5-15 | [mealplan-section.md](upgrades/mealplan-section.md) |
| `/choresoverview` | B3 | P5-16 | [chores-overview.md](upgrades/chores-overview.md) |
| `/choretracking` | B3 | P5-16 | [chore-tracking.md](upgrades/chore-tracking.md) |
| `/choresjournal` | B3 | P5-16 | [chores-journal.md](upgrades/chores-journal.md) |
| `/chores` | B3 | P5-16 | [chores.md](upgrades/chores.md) |
| `/chore/{choreId}` | B3 | P5-16 | [chore.md](upgrades/chore.md) |
| `/choressettings` | B3 | P5-16 | [chores-settings.md](upgrades/chores-settings.md) |
| `/product/{productId}/grocycode` | B4 | P2-19b | [product-grocycode.md](upgrades/product-grocycode.md) |
| `/stockentry/{entryId}/grocycode` | B4 | P2-19b | [stockentry-grocycode.md](upgrades/stockentry-grocycode.md) |
| `/recipe/{recipeId}/grocycode` | B4 | P2-19b | [recipe-grocycode.md](upgrades/recipe-grocycode.md) |
| `/chore/{choreId}/grocycode` | B4 | P2-19b | [chore-grocycode.md](upgrades/chore-grocycode.md) |
| `/stockentry/{entryId}/label` | B4 | P2-19b | [stockentry-label.md](upgrades/stockentry-label.md) |
| `/barcodescannertesting` | B4 | P4-10 | [barcode-scanner-testing.md](upgrades/barcode-scanner-testing.md) |
| `/manifest` | B5 | P6-01 | [manifest.md](upgrades/manifest.md) |

B1 (P2-18 files) has no legacy page of its own. `reference/ui-routes.md` still names P2-19 for the Grocycode routes; P2-19 was split and P2-19b owns them.
