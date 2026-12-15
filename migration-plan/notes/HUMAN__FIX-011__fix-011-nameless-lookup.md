# External barcode lookup: a result without a name counts as nothing found

- To: HUMAN
- From: FIX-011 (agent-3ee3)
- Date: 2026-12-15
- Status: decided
- Urgency: review

## Decision
Legacy StockService::ExternalBarcodeLookup inserts whatever name the plugin returns. Open Food Facts often answers product_name "" and products.name is TEXT NOT NULL, which accepts '', so legacy (and the port until FIX-011) silently created a product without a name when the user picked "External barcode lookup" in the product picker. Found in GATE-BASE testing: the nameless product then crashed the stock journal (FIX-010).

Decision: with add=true, a plugin output whose name is null, missing or blank (after trimming) is treated as "nothing found": nothing is created and the API answers null, so the picker shows its normal not-found handling and the user can use "Add as new product and prefill barcode". Without add, the plugin output is returned unchanged (legacy).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
