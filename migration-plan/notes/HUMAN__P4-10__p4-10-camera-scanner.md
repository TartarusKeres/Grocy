# Camera scanner: engine, picker defaults, plugin name in shell data

- To: HUMAN
- From: P4-10 (agent-b097)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Engine: native BarcodeDetector when it reads EAN-13 (Android/macOS Chrome), else ZXing (@zxing/browser, as legacy), same six formats as legacy. We open the stream ourselves (back camera or the stored `cameraId`) so torch/capabilities use the track directly.
- Sound: the dialog plays the P6-01 barcodescannerbeep on a camera scan (task text). Legacy's camera scanner did not beep itself; legacy purchase/consume beep in scan mode on picker change, so those pages may beep twice, which is audibly one beep.
- ProductPicker now defaults to the camera source (unless FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING) and to the configured lookup plugin for "E"; pass `barcodeSources={[]}` / `externalLookup={null}` to opt out. Pages need no wiring.
- Plugin name: new `ShellData.externalBarcodeLookupPluginName` ('' when none loads; only for authenticated sessions), legacy `StockController::__construct` set it on stock pages only; the picker is only used there.
- The camera button sits next to the input (P4-04 slot), not absolutely inside it; torch is a labelled toggle button ("Torch on/off", aria-pressed) instead of an icon-only button; the scanned list on /barcodescannertesting is a list with "Hit"/"Miss" text (no colour-only status) instead of a multi-select.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
