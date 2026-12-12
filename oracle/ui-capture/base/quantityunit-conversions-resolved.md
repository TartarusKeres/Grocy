# /quantityunitconversionsresolved

- Legacy: `StockController::QuantityUnitConversionsResolved`
- Blade view: `views/quantityunitconversionsresolved.blade.php`
- View JS: `public/viewjs/quantityunitconversionsresolved.js`
- Owner: P5-04.
- Source: code (view, view JS, controller). Both modes checked on the runner.

## Layout
- Title "QU conversions resolved"; with `?product=<id>` a subtitle "Product <name>". Filter: select "Quantity unit" (All plus active units) and Clear filter (the select filters on both From and To columns).
- Read-only table `#qu-conversions-resolved-table`: Quantity unit from, Quantity unit to, Factor, and a last column with the sentence "This means 1 %1$s is the same as %2$s %3$s". Sorted by From. No row buttons.

## Query parameters
- `product=<id>`: rows resolved for that product (`product_id = id`). Runner: product 1 shows 1 row (Pack to Pack, 1).
- Without it: only rows with `product_id IS NULL` (default conversions). Runner: none in the demo data ("No data available in table").

## Notes
- The data comes from the cache table `cache__quantity_unit_conversions_resolved`; the new read model must keep the NULL versus empty-string distinction (see the P0-02 note).
