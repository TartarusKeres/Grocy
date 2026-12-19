# FIX-012 · UPC-A barcodes gain a leading 0 when scanned; camera options on /scan

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Reported by the human (2026-12-19): on /scan and /purchase a camera scan of a specific product adds a leading 0, so the product is not found and the create-product dialog opens. Also asked: torch and camera selection on /scan like the other camera views. |

## Goal

A 12-digit UPC-A barcode resolves to its product whether it was stored or scanned as UPC-A (12 digits) or as its EAN-13 form (a leading 0), and the /scan camera view offers camera selection and the torch like the scanner dialog.

## Owns (exclusive write scope)

- `web/src/components/grocy/barcode-scanner/engine.ts` (adopt from P4-10)
- `web/src/components/grocy/barcode-scanner/engine.test.ts` (adopt from P4-10)
- `web/src/components/grocy/product-picker/match.ts` (adopt from P4-04)
- `web/src/components/grocy/product-picker/match.test.ts` (adopt from P4-04)
- `web/src/features/scan/components/scan-camera.tsx` (adopt from ADD-001)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), handoff notes of P4-04, P4-10, ADD-001

## Tasks

- [x] Camera engine: read UPC-A and UPC-E too (native `BarcodeDetector` and ZXing), so a UPC-A is reported with its 12 digits instead of as an EAN-13 with a leading 0.
- [x] `resolveProductCode`: a 13-digit code starting with 0 also matches the stored 12-digit UPC-A and vice versa; the selection carries the stored barcode (so barcode defaults are found).
- [x] /scan camera view: camera select (shared `cameraId` storage) and a torch button (auto torch flag) as in `CameraScannerDialog`.
- [x] Unit tests for the matching and the engine formats.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] `resolveProductCode(products, "0012345678905")` finds a product stored with `012345678905`, and the reverse.

## Notes & pitfalls

- Record the matching rule with `mp decide` (legacy matched the exact string only).

## Handoff notes

**What changed**
- `components/grocy/barcode-scanner/engine.ts`: reads UPC-A and UPC-E too (native and ZXing), so a 12-digit UPC-A is no longer reported as an EAN-13 with a leading 0.
- `components/grocy/product-picker/match.ts`: `resolveProductCode` falls back to the other UPC-A spelling (`0`+12 digits ↔ 12 digits) when no exact match exists and returns the stored spelling as `barcode`; new export `upcTwin(code)`. Applies to every product picker and /scan.
- `features/scan/components/scan-camera.tsx`: camera select (shared `cameraId` localStorage key) and torch button (auto torch flag honoured, kept across the per-read restarts).

**Decision**: `fix-012-upc-a-ean-13`.

**Tests**: match.test.ts (both directions, non-UPC codes untouched), engine.test.ts (formats); e2e barcode-scanner.spec and scan.spec pass.

**Not done**: existing stored barcodes are not normalised; server-side lookups by exact barcode (e.g. `product_barcodes_view?query[]=barcode=`) still need the stored spelling, which the picker now supplies.

## Work log

- 2026-12-19 · agent-a34d · UPC-A/EAN-13 equivalent matching, UPC formats in the camera engine, camera select and torch on /scan
