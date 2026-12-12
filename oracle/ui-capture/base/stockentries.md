# /stockentries

- Legacy: `StockController::Stockentries`
- Blade view: `views/stockentries.blade.php`
- View JS: `public/viewjs/stockentries.js`
- Owner: P5-07. ADR-011: userfield columns, "Print stock entry label" and the stock entry label page link are dropped.
- Source: code (view, view JS, controller). Columns, row buttons, menu and query parameters checked on the runner (`demo`, fixed clock).

## Layout
- Title "Stock entries"; filters Product (product picker), Location select (All plus active locations), Clear filter. Without `embedded` all filters show; with it the filter column (`hide-when-embedded`) is hidden.
- Table `#stockentries-table` (runner: 83 entries): Product, Amount (with opened amount), Due date (with relative time), Location, Store, Price ("$1.75 per Bottle"), Purchased date (with relative time), Note visible by default; Timestamp hidden by default (Table options dialog), plus hidden helper columns product id and purchased date. Due date, location, store and price columns follow the feature flags (due date, location and price tracking).
- Row buttons: Consume this stock entry, Mark this stock entry as open, Edit stock entry (dialog `/stockentry/{id}?embedded`). Row menu: Add to shopping list, Purchase, Consume (`/consume?embedded&product&locationId&stockId`), Transfer (same parameters), Inventory, Consume this stock entry as spoiled, Search for recipes containing this product, Product overview (product card modal), Stock journal, Stock journal summary, Edit product (`/product/{id}`), Download Stock entry Grocycode (`/stockentry/{id}/grocycode?download=true`), Open stock entry label in new window (`/stockentry/{id}/label`).

## Query parameters
- `product=<id>`: prefills the product picker and filters the table (runner: `?product=4` shows 5 entries). The picker handles it, there is no JS for it in this file.
- `embedded`: hides the filters. Used by the stock overview menu (`/stockentries?embedded&product=<id>`).
- `location` is not read (runner: ignored).

## Behaviour
- Consume this entry: `POST stock/products/{product}/consume` with `amount` (the entry's amount for the quick amount), `location_id`, `stock_entry_id`, `spoiled`; toast "Removed %1$s of %2$s from stock" with Undo (`UndoStockBookingEntry`, `POST stock/bookings/{id}/undo`); the row refreshes (`GET stock/entry/{id}`) or disappears.
- Open: `POST stock/products/{product}/open` with `amount` and `stock_entry_id`, toast "Marked %1$s of %2$s as opened".
- The product picker filter redraws the table on change and on every key up; Location filter searches the Location column by text.
