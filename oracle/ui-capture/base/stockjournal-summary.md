# /stockjournal/summary

- Legacy: `StockController::JournalSummary`
- Blade view: `views/stockjournalsummary.blade.php`
- View JS: `public/viewjs/stockjournalsummary.js`
- Owner: P5-11.
- Source: code (view, view JS, controller). Filters, columns and query parameters checked on the runner.

## Layout
- Title "Stock journal summary"; filters Search, Product, Transaction type, User (all selects "All" plus values), Clear filter.
- Table `#stock-journal-summary-table`: Product, Transaction type, User, Amount (summed per product, type and user; with unit). Runner: 28 rows (first: Beer, Purchase, Demo User, 12 Bottles).

## Query parameters
- Read by the server as filters on the summary rows: `product_id=<id>`, `user_id=<id>`, `transaction_type=<type>`. The selects do not reflect them (runner: `?product_id=4` returns 1 row while the Product select still shows "All").
- `product` (what the stock entries menu links use) is not read (runner: `?product=4` shows all rows). The stock overview menu uses `product_id`.
- `embedded` is used in dialogs.

## Behaviour
- All filters are client side after load: the Product select does an exact-match regex on the Product column, the others search their column; Clear filter resets all.
