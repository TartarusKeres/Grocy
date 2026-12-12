# Legacy UI capture (base version)

Behavioural and visual reference of the legacy pages that the base-version UI agents rebuild (P0-04a).
Built from the legacy Blade views and view JS in `views/` and `public/viewjs/`, plus the controller route table.

## Contents

- `base/<route-slug>.md`: one note per base-version route (max ~60 lines each). Visible sections, actions, query parameters, dialogs.
- `base/screens/`: desktop screenshots (1440 px, PNG) for the eight pages listed in P0-04a: stockoverview, purchase, consume, transfer, inventory, shoppinglist, product (`product_1.png`, product id 1), products.
  Captured from the runner with the `demo` fixture (`reset.sh demo 8111`), logged in as `Demo User` / `admin`. Three files (stockoverview, product_1, products) were over 150 KB, so they were reduced to a 128-colour palette with Pillow `quantize`; the others are plain captures.
- `capture.ts`: reusable Playwright capture script (route list as input) for P0-04b.

## Reproduce

```bash
oracle/legacy-runner/reset.sh demo 8111
ORACLE_USER="Demo User" ORACLE_PASSWORD=admin node --experimental-strip-types oracle/ui-capture/capture.ts oracle/ui-capture/base/screens /stockoverview /purchase /consume /transfer /inventory /shoppinglist /product/1 /products
```

The `_fresh` runner has no products, so screenshots from it are empty. The script defaults to `admin`, which only exists in the `empty` and `edge`-style fixtures; the `demo` fixture uses `Demo User`.

## Status and caveats

- Notes are a **static read** of the views and JS. Lines marked "to be checked in the runner" have not been verified against a running legacy app.
- Routes whose owner WP is not in the `base` release are not covered here (see P0-04b).
- Routes dropped by ADR-011 (userfields, user entities, batteries, tasks, equipment, calendar, API docs, API keys) are excluded.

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
