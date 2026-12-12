# /stockoverview

- Legacy: `StockController::Overview`
- Blade view: `views/stockoverview.blade.php`
- View JS: `public/viewjs/stockoverview.js`
- Owner: P5-07. ADR-011: userfield columns, "Print Product Grocycode on label printer" and the product label type are dropped.
- Source: code (view, view JS, controller). Layout, status messages, columns, row buttons and menu, table options and query parameters checked on the runner (`demo`, fixed clock). Screenshot: `screens/stockoverview.png`.

## Layout
- Title "Stock overview" with "24 Products, $343.58 total value" (count of non-hidden products from `GET stock`, plus summed value with price tracking). Related links: Journal (`/stockjournal`), Stock entries (`/stockentries`), Reports menu (Spendings → `/stockreports/spendings`), Location Content Sheet (`/locationcontentsheet`).
- Status messages, each a clickable filter that sets the Status select: "1 product is expired", "3 products are overdue", "4 products are due within the next 5 days", "2 products are below defined min. stock amount". Counts come from `GET stock/volatile?due_soon_days=<stock_due_soon_days>` in the browser and ignore products with `hide_on_stock_overview`.
- Filters: Search, Location select (All plus active locations), Product group select, Status select (All, Due soon, Overdue, Expired, Below min. stock amount, In stock products), Clear filter (resets all four).
- Table `#stock-overview-table`, default columns Product, Amount, Next due date (with relative time). Hidden by default, shown through the Table options dialog (Hide/view columns, Group by None / Product group / Next due date / Last purchased / Min. stock amount / Parent product / Default location / Default store, Reset, OK): Product group, Value, kcal per stock quantity unit, kcal, Last purchased, Last price, Min. stock amount, Product description, Parent product, Default location, Product picture, Average price, Default store. Plus hidden helper columns (location, status, product group) used by the filters. Due date column hidden without due date tracking; value and price columns without price tracking.
- Amount cell: amount and unit, "%s opened" when some are opened, and for parent products a sigma line with the aggregated amount.
- Row colours: expired (due type 1) grey, overdue (due type 2) red, due within the due-soon days yellow, below min stock blue.
- Row buttons: Consume 1 <unit> of <product> (the quick consume amount), Consume all <product> which are currently in stock, Mark 1 <unit> of <product> as open (opened tracking only; disabled when nothing is left to open). Row menu: Add to shopping list (dialog `/shoppinglistitem/new?embedded&updateexistingproduct&list=1&product=<id>`), Purchase, Consume, Transfer (location tracking), Inventory (each a dialog `/<page>?embedded&product=<id>`; Consume and Transfer disabled without stock), Search for recipes containing this product (`/recipes?search=<name>`), Product overview (product card modal), Stock entries, Stock journal, Stock journal summary (dialogs, the last with `product_id=`), Edit product (`/product/<id>?returnto=/stockoverview`), Download Product Grocycode.
- Clicking the product name opens the product card modal (`productcard-modal`).

## Query parameters
- None. The page reads no query parameters (the P0-04a note listed `include_out_of_stock`, `product` and `location`; none exists). The runner ignores all of them. Out-of-stock products are shown only when the user setting `stock_overview_show_all_out_of_stock_products` is on; otherwise the server returns `is_in_stock_or_below_min_stock = 1` rows.

## Behaviour
- Consume buttons: `POST stock/products/<id>/consume` (`amount`, `spoiled` false, `allow_subproduct_substitution`), then reload the product row from `GET stock/products/<id>` and toast "Removed %1$s of %2$s from stock" with an Undo link (`UndoStockTransaction`). Open button: `POST stock/products/<id>/open`, toast "Marked %1$s of %2$s as opened" with Undo. Rows update in place; the statistics and the messages are refreshed.
