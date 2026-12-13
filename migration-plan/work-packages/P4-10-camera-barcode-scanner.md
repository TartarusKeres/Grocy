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

- [x] `@zxing/browser` (or native BarcodeDetector when available), camera selection persisted, torch auto-on (`FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA`), disabled via `FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING`, dialog UI, sound on scan (uses P6-01 sound API if present).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/components/grocy/barcode-scanner/`, import from `@/components/grocy/barcode-scanner`)
- `CameraScanButton({ onScan, disabled, target?, open?, onOpenChange? })`: camera button + "Scan a barcode" dialog; renders nothing with `FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING` (`useCameraScanningEnabled()`).
- `CameraScannerDialog({ open, onOpenChange, onScan })`: live video, camera select (localStorage `cameraId`, legacy key), torch toggle when the track has one (auto-on after 250 ms with `FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA`), beeps (P6-01 `uiSound.barcodeScannerBeep`) and closes on the first code. Start errors: legacy toast "Error while initializing the barcode scanning library" + info `CAMERA_ACCESS_HINT`, stored camera forgotten.
- `engine.ts`: `startCameraScan(video, deviceId|null, onDetected) → { track, stop }` (native BarcodeDetector if it reads EAN-13, else ZXing; legacy formats), `listCameras`, `hasTorch`, `setTorch`, `cameraConstraints`.
- `createCameraBarcodeSource()`: a product-picker `BarcodeSource` (button + "C" retry). `externalBarcodeLookup(pluginName)` / `lookupAndAddBarcode(barcode)`: GET `stock/barcodes/external-lookup/{barcode}?add=true` → `{id}|null`.
- `/barcodescannertesting` page (`app/(app)/barcodescannertesting/page.tsx` + `barcode-scanner-testing.tsx`): expected barcode, scan field + camera (enabled from 2 chars), Enter/blur/camera checks, Hit // Miss counters, newest-first list, `?barcode=` prefill.
- `ShellData.externalBarcodeLookupPluginName` (adopted `components/layout/shell-data.ts`): plugin display name, `''` when none.
- Tests: `engine.test.ts`, `barcode-scanner.test.tsx` (dialog, camera choice, torch, errors, retry, picker defaults), `barcode-scanner-testing.test.tsx`, e2e `tests/e2e/barcode-scanner.spec.ts` (keyboard + real ZXing decode from Chromium's fake camera fed `tests/e2e/fixtures/camera-ean13-4006381333931.mjpeg`).

**Picker change**: `ProductPicker` now defaults `barcodeSources` to the camera and `externalLookup` to the configured plugin ("E" with its name badge). Pages need no wiring; pass `barcodeSources={[]}` / `externalLookup={null}` to opt out.

**Decision**: `p4-10-camera-scanner` (engine choice, beep on camera scan, picker defaults, plugin name in shell data, button beside input, labelled torch, list instead of multi-select).

**Notes**: `P5-01__P4-10__barcodescannertesting-stub-replaced` (the moved stub's P5-01 marker is gone).

**Tips**
- Any barcode input outside the picker: `<CameraScanButton target="my_input" disabled={…} onScan={(code) => …} />` next to it.
- E2E with a camera: `test.use({ launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-video-capture=<mjpeg>"] } })` (keep `executablePath` from `PLAYWRIGHT_CHROMIUM_EXECUTABLE`). Linux Chromium has no BarcodeDetector, so ZXing runs.
- Component tests: mock `./engine` (or `@/components/grocy/barcode-scanner`) and capture `onDetected`; radix Select needs `Element.prototype.scrollIntoView ??= () => {}`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-b097 · Camera barcode scanner (native BarcodeDetector/ZXing, camera choice, torch, beep), picker camera + external lookup defaults, /barcodescannertesting page, e2e with fake camera
- 2026-12-13 · agent-b097 · Camera barcode scanner (native BarcodeDetector/ZXing, camera choice, torch, beep), picker camera + external lookup defaults, /barcodescannertesting page, e2e with fake camera
