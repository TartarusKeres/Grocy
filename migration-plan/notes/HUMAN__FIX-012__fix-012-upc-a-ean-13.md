# UPC-A and its EAN-13 form (leading 0) are the same barcode

- To: HUMAN
- From: FIX-012 (agent-a34d)
- Date: 2026-12-19
- Status: decided
- Urgency: review

## Decision
Legacy matched scanned text against stored barcodes by exact string only, and its camera scanner read only EAN-13 among the UPC/EAN family, so a 12-digit UPC-A came out as "0" + 12 digits and missed a product stored with the 12-digit code (reported by the human 2026-12-19 on /scan and /purchase).

- The camera engine now also reads UPC-A and UPC-E (native BarcodeDetector formats upc_a/upc_e, ZXing UPC_A/UPC_E), so UPC-A codes are reported with 12 digits.
- resolveProductCode (every product picker and /scan) first matches exactly (case-insensitive, unchanged); when nothing matches, a 13-digit code starting with 0 also matches the stored 12-digit code and a 12-digit code matches a stored "0"+12. The selection then carries the stored spelling, so the barcode's defaults (amount, unit, store, price) are found.
- No other codes are rewritten; stored barcodes are not changed.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
