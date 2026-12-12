# /stockjournal

- Legacy: `StockController::Journal`
- Blade view: `views/stockjournal.blade.php`
- View JS: `public/viewjs/stockjournal.js`
- Owner: P5-11.
- Source: code (view, view JS, controller). Filters, columns, undo button and query parameters checked on the runner (`demo`, fixed clock).

## Layout
- Title "Stock journal"; related link "Journal summary" (→ `/stockjournal/summary`; hidden when embedded). Filters: Search, Product (All plus active products), Transaction type (All, Consume, Inventory correction, Product opened, Purchase, Self-production, Stock entry edited (new values), Stock entry edited (old values), Transfer From, Transfer To), Location (all locations, location tracking only), User (All plus users), Date range (1 month, 6 months, 1 year, 2 years, All), Clear filter.
- Table `#stock-journal-table`: Product, Amount (with unit), Transaction time (with relative time), Transaction type, Location, Done by, Note. Sorted newest first. Runner: 88 rows. First column: Undo transaction button (disabled once undone). Undone rows are muted.

## Query parameters
- `months=<n>`: server side limit on `row_created_timestamp` (default 6; the select's "All" is 9999). Changing the select sets `months` and reloads the page; Clear filter removes it and resets to 6.
- `product=<id>` (integer): server side filter on the product, and the Product select preselects it (runner: `?product=4` shows 5 rows). Used by the stock overview and stock entries dialogs together with `embedded`.
- `embedded`: hides the summary link and parts of the page chrome (`hide-when-embedded`).
- Type, location and user filters are client side only, with no query parameter.

## Behaviour
- Undo: `POST stock/bookings/{id}/undo`. All rows with the same `correlation_id` (for example both halves of a transfer) are marked muted, the name is struck through, "Undone on <time>" is added and their Undo buttons are disabled. Errors only go to the console.
