# Product picker: workflows return through the product form, add-barcode flow in state

- To: HUMAN
- From: P4-04 (agent-04a9)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
1. "Add as new product" (P), "…and prefill barcode" (A) and the external lookup (E) navigate to the product form (P5-06) with legacy flow/returnto parameters instead of an inline create dialog: the full product form is P5-06's, and it already speaks that protocol (returns with ?product-name=). The picker reads product-name / product / flow+barcode on mount, then strips flow, barcode and product-name from the URL (router.replace).
2. "Add as barcode to existing product" (B) no longer reloads the page with ?flow=InplaceAddBarcodeToExistingProduct: the picker keeps the barcode pending in its controller (useProductPicker); the page calls controller.savePendingBarcode(extras) after a successful submit (legacy page JS posted objects/product_barcodes). The barcode is added to the product's search data at once (legacy FinishFlow).
3. Barcode matching is exact and case-insensitive per barcode. Legacy used a CSS substring selector on "<barcodes>," which also matched suffixes of other barcodes (e.g. "006" matched "4006"); dropped as a bug.
4. A full barcode or grocycode followed by Enter/Tab resolves the code even when the filtered list has an active option (USB scanners type fast and press Enter).
5. Camera scanning ("C") and the external lookup ("E") exist only as extension points (BarcodeSource with Control/retry, ExternalBarcodeLookup); P4-10 supplies them (ADR-011 scope for P4-04).
6. The legacy label tooltip "Type a new product name or barcode and hit TAB or ENTER to start a workflow" is visible hint text (P5-06 precedent). A failed existence check shows nothing (legacy only logged it).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
