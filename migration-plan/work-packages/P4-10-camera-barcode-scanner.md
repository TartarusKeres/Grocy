# P4-10 · Camera barcode scanner & barcode extras in the product picker

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | B4 |
| Depends on | [P1-13](P1-13-design-system-application-shell.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-11](P4-11-page-templates-ux-patterns.md), [P3-06](P3-06-api-printing-external-barcode-lookup.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Scan barcodes with the device camera.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Moved in from P5-01: the `/barcodescannertesting` page (`web/src/app/(app)/barcodescannertesting/page.tsx`).
- **Handover (PROTOCOL 5.5):** this WP also owns `web/src/components/grocy/product-picker/**`, to add the camera scan button and the external-lookup → create-product flow (P3-06).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/barcode-scanner/**`
- `web/src/app/(app)/barcodescannertesting/page.tsx` (+ siblings per ui-routes rules) (moved from P5-01, ADR-011)
- `web/src/components/grocy/product-picker/**` (handover after P4-04, ADR-011)
- `web/src/components/layout/shell-data.ts` (adopted from P1-09, P1-13, P4-03: P4-10: add externalBarcodeLookupPluginName to the shell data (legacy Grocy.ExternalBarcodeLookupPluginName) for the product picker's E workflow)
- `web/tests/e2e/barcode-scanner.spec.ts` (adopted from nobody: P4-10 page smoke test and its fake-camera video)
- `web/tests/e2e/fixtures/camera-ean13-4006381333931.mjpeg` (adopted from nobody: P4-10 page smoke test and its fake-camera video)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-10
- `public/viewjs/components/camerabarcodescanner.js`
- `views/components/camerabarcodescanner.blade.php`

## Tasks

- [ ] `@zxing/browser` (or native BarcodeDetector when available), camera selection persisted, torch auto-on (`FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA`), disabled via `FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING`, dialog UI, sound on scan (uses P6-01 sound API if present).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
