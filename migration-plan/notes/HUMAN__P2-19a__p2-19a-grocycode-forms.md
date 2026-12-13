# Grocycode parsing: legacy forms kept, battery unsupported, non-numeric product ids

- To: HUMAN
- From: P2-19a (agent-267a)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Parser follows helpers/Grocycode.php: split on ':', magic `grcy` and the type are case-sensitive, the id and extra fields are not validated, a missing id reads as '' (PHP null imploded), empty extra fields are kept (`grcy:p:1:` targets stock_entry_id '' like legacy `if ($gc->GetExtraData())`).
Battery (`b`, dropped by ADR-011) parses as `unsupported-type`, so `isGrocycode('grcy:b:1')` is false. The stock resolver still throws `Invalid Grocycode` for it, as legacy GetProductIdFromBarcode did for any non-product type, instead of falling through to the plain-barcode lookup.
Deliberate difference: a product grocycode whose id is not a whole number (`grcy:p`, `grcy:p:abc`) throws NotFoundError('Product does not exist') in resolveStockGrocycode. Legacy passed the text on as product id and the stock service failed later with the same message for most operations; this keeps product_id a number for callers.
Resolution is pure (no DB). The NOCASE product_barcodes lookup stays with getProductIdFromBarcode (P2-04), which should call resolveStockGrocycode first.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
