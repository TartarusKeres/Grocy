# product form barcode links

- To: P5-05
- From: P5-06
- Date: 2026-12-13
- Status: open
- Urgency: fyi

## Context

The product form (P5-06, `web/src/features/product-form/components/product-sub-tables.tsx`) lists the product's barcodes. Legacy opened `/productbarcodes/new?embedded&product=<id>` and `/productbarcodes/<id>?embedded&product=<id>` in an iframe dialog and reloaded on `ProductBarcodesChanged`. The new form navigates to the page instead (decision `p5-06-subforms-as-pages`).

## Request / information

The links are `/productbarcodes/new?product=<id>&returnto=%2Fproduct%2F<id>` (Add) and `/productbarcodes/<barcodeId>?product=<id>&returnto=%2Fproduct%2F<id>` (Edit). Please make the barcode form go back to `returnto` (or `/product/<product>` when only `product` is given) after Save and on Cancel. Accept only same-origin paths (`/…`, not `//…`); `safeReturnPath` in `web/src/features/product-form/values.ts` does that check. If you prefer a dialog, export it and P5-06's table can open it later; the links keep working either way.

## Resolution
