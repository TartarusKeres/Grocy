# /products

- Legacy: `StockController::ProductsList`
- Blade view: `views/products.blade.php`
- View JS: `public/viewjs/products.js`
- Owner: P5-05. ADR-011: "Configure userfields", userfield columns and the label printer menu entries are dropped. Screenshot: `screens/products.png`.
- Source: code (view, view JS, controller). Columns, row buttons and menu, filters, query parameters and the merge dialog checked on the runner (`demo`, fixed clock).

## Layout
- Title "Products"; buttons Add (→ `/product/new`), Configure userfields (dropped), "Presets for new products" (→ `/stocksettings#productpresets`).
- Filters: Search, Product group (All plus active groups), Status (All, In stock products, Out of stock products), "Show disabled" checkbox, Clear filter.
- Table `#products-table` (runner: 29 products, first Beer): Name, Location, Min. stock amount, Default quantity unit purchase, Quantity unit stock, Product group visible by default; Default store, Grocycode (image) and Product picture hidden by default (Table options dialog). Location follows location tracking, store follows price tracking. Disabled products are muted.
- Row buttons: Edit this item (→ `/product/{id}`), Delete this item; menu: Copy, Merge (a label printer entry is dropped). Product name opens the product card.
- Merge dialog (`#merge-products-modal`): selects "Product to keep" (preselected to the row's product) and "Product to remove" (empty), both listing all products; OK.

## Query parameters
- `product-group=<id>`: preselects the Product group filter (runner: `?product-group=2` shows 1 row).
- `filter=<value>`: sets the Status select to that option value. The option values are `all`, `only_in_stock`, `only_out_of_stock`; other values leave the select empty (runner: `?filter=outofstock` is ignored, 29 rows).
- `include_disabled`: also lists inactive products and ticks "Show disabled"; the checkbox adds or removes the parameter and reloads.

## Behaviour
- Delete: confirm `Are you sure you want to delete product "%s"?` plus "This also removes any stock amount, the journal and all other references of this product - consider disabling it instead, if you want to keep that and just hide the product.", then `DELETE objects/products/{id}` and reload `/products`.
- Copy: `POST stock/products/{id}/copy`, then opens `/product/{new id}`.
- Merge: validates both selects, `POST stock/products/{keep}/merge/{remove}`, then reloads `/products`. All references to the removed product move to the kept one.
- Search value `all` clears the filter (legacy quirk).
