# /products

- Legacy: `StockController::ProductsList`
- Blade view: `views/products.blade.php`
- View JS: `public/viewjs/products.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Products table. Columns: Name, Location, Min. stock amount, Default quantity unit purchase, Quantity unit stock, Product group, Default store, Grocycode, Product picture.
- Status filter, product group filter, "include disabled" toggle.
- "Merge products" dialog: "Product to keep" and "Product to remove" selects.

## Query parameters
- `product-group`: preselects the product group filter.
- `filter`: preselects the status filter.
- `include_disabled`: shows disabled products.

## Actions
- Row opens the product form. Add product button opens `/product/new`.
