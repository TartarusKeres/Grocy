# Camera fallback decoder: zxing-wasm (barcode-detector ponyfill), self-hosted

- To: HUMAN
- From: FIX-013 (agent-a34d)
- Date: 2026-12-19
- Status: decided
- Urgency: review

## Decision
The human asked for the most accurate and fastest barcode library (2026-12-19). Compared: native BarcodeDetector (Chrome Android/macOS only, not iOS Safari/Firefox), @zxing/browser (pure JS, maintenance mode), html5-qrcode (wrapper of the same), zxing-wasm/zxing-cpp (WebAssembly, maintained, clearly faster and more accurate on 1D codes), Scandit/STRICH/Dynamsoft (best, but paid licences with online checks).

Chosen: native BarcodeDetector first (unchanged), otherwise the `barcode-detector` ponyfill (zxing-wasm 3.x). @zxing/browser was removed (@zxing/library stays: grocycode image tests use it).
- The reader binary is committed as web/public/zxing/zxing_reader.wasm and located via `prepareZXingModule({ overrides: { locateFile } })` behind the base path: no CDN, works offline. engine.test.ts checks its sha256 against the installed version's ZXING_WASM_SHA256, so a dependency bump without copying the file fails the tests (copy from node_modules/zxing-wasm/dist/reader/).
- One detect loop for both detectors. stop() only detaches its own stream from the video element (React dev double effects otherwise blanked the newer scan).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
