# User barcode lookup plugins are ES modules in data/plugins/<name>.mjs

- To: HUMAN
- From: P2-17 (agent-b520)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
STOCK_BARCODE_LOOKUP_PLUGIN keeps the legacy names. Resolution: <dataPath>/plugins/<name>.mjs (default export or named `plugin`: { name, lookup(barcode, { locations, quantityUnits, userSettings, fetch }) }) takes precedence over the built-ins OpenFoodFactsBarcodeLookupPlugin and DemoBarcodeLookupPlugin. Names must match [A-Za-z0-9_-]+ (legacy interpolated the name into a path). A lone legacy .php plugin is "Plugin X was not found" plus a log warning. All failures (plugin errors, invalid output, not found, existing product) are BarcodeLookupError (GrocyError) with the legacy messages so the route can answer 400. Unknown product keys in plugin output fail with "table products has no column named X" (the SQLite error legacy surfaced). OpenFoodFacts uses product_name_en only (English only, ADR-011). Security notes and the PHP->JS migration guide are in web/src/server/plugins/barcode-lookup/README.md.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
