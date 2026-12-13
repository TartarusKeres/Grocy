# External lookup creates product, barcode and conversion in one transaction

- To: HUMAN
- From: P2-17 (agent-b520)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy StockService::ExternalBarcodeLookup saves product, barcode and conversion without a transaction. When purchase and stock unit differ and no default conversion exists, the product INSERT hooks already create a factor-1 conversion and the explicit insert fails with "QU conversion already exists": legacy then leaves the product and barcode behind (with factor 1). The port runs the three inserts in withTransaction: same error message, nothing written. The picture is still downloaded before the inserts (legacy order); on rollback the file stays, like legacy.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
