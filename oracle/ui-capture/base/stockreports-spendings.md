# /stockreports/spendings

- Legacy: `StockReportsController::Spendings`
- Blade view: `views/stockreportspendings.blade.php`
- View JS: `public/viewjs/stockreportspendings.js`
- Owner: P5-11.
- Source: code (view, view JS, controller). Defaults, table, chart and `start_date`/`end_date` checked on the runner.

## Layout
- Title "Stock report / Spendings"; "Group by:" buttons Product, Product group, Store; Date range picker (`#daterange-filter`, a daterangepicker with cancel); Product group select (All, each group, Ungrouped; used when grouped by product); Clear filter.
- A Chart.js doughnut chart with outside labels (`#metrics-chart`, type `outlabeledDoughnut`) above the table, coloured with the Paired12 palette; chart values come from the table cells (`data-chart-value`).
- Table `#metrics-table`: Name, Total (currency), Product group (hidden when grouped by product group or store). Runner: grouped by product, 23 rows (first: Beer $21.03, 07 Beverages).

## Query parameters
- `start_date` and `end_date` (ISO dates, both needed): the range on `purchased_date`. Default: the 1st of the current month to its end (runner default 2026-01-01 - 2026-01-31). `?start_date=2026-01-01&end_date=2026-01-10` gave 21 rows.
- `group-by=product|productgroup|store` (default product).
- `product-group=<id>|ungrouped`: filter, only with group-by product.

## Behaviour
- Every control sets its query parameter and reloads the page (server side report). Totals are `SUM(amount * price)` of purchases (`products_price_history`), excluding self-production.
- Cancel on the date picker removes the product-group parameter and reloads.
