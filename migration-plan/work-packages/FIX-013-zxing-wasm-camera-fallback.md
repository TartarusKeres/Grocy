# FIX-013 · Camera scanning fallback: zxing-wasm instead of @zxing/browser

| | |
|---|---|
| Phase | [4 – Shared UI](../phases/phase-4-shared-ui.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Requested by the human (2026-12-19): use the best barcode library for accuracy and speed. Without a native `BarcodeDetector` (iOS Safari, Firefox, desktop Chrome on Windows/Linux) the engine used pure-JS `@zxing/browser`; zxing-cpp compiled to WebAssembly is faster and more accurate. |

## Goal

The camera engine keeps the native `BarcodeDetector` where the browser has one and otherwise uses the `barcode-detector` ponyfill (zxing-cpp/zxing-wasm), with its `.wasm` file served by the app itself (no CDN, works offline).

## Owns (exclusive write scope)

- `web/src/components/grocy/barcode-scanner/engine.ts` (adopt from FIX-012)
- `web/src/components/grocy/barcode-scanner/engine.test.ts` (adopt from FIX-012)
- `web/public/zxing/**`
- `web/package.json`, `web/pnpm-lock.yaml` (shared-append: one dependency swap)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), handoff notes of P4-10 and FIX-012

## Tasks

- [x] Add `barcode-detector`; remove `@zxing/browser` if nothing else imports it (`@zxing/library` stays while other code uses it).
- [x] Engine: native detector first; otherwise the ponyfill with the same formats; one detect loop for both.
- [x] Serve the zxing reader `.wasm` from `public/zxing/` and point the ponyfill at it (respect the base path).
- [x] Tests: engine unit tests for both paths; e2e camera scan on /barcodescannertesting and /scan.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] No request to a third-party host when scanning.

## Notes & pitfalls

- Record the library choice with `mp decide`.

## Handoff notes

**What changed**
- `components/grocy/barcode-scanner/engine.ts`: native `BarcodeDetector` when it reads EAN-13, otherwise the `barcode-detector/ponyfill` (zxing-cpp as WebAssembly), loaded lazily. Same formats (incl. UPC-A/E from FIX-012), one detect loop. New export `ZXING_WASM_PATH`.
- `web/public/zxing/zxing_reader.wasm` (~0.95 MB) served by the app; `locateFile` points there behind the base path. No CDN request.
- Dependencies: `barcode-detector` 3.2.6 added, `@zxing/browser` removed.
- stop() only detaches its own stream from the video (fixes blank video after React dev double effects / camera switch).

**Decision**: `fix-013-zxing-wasm`.

**Tests**: engine.test.ts (native path, ponyfill fallback, locateFile, sha256 of the public wasm vs the installed version); e2e barcode-scanner.spec (fake camera, now decoded by zxing-wasm) and scan.spec pass.

**Tip**: when bumping `barcode-detector`/`zxing-wasm`, copy `node_modules/zxing-wasm/dist/reader/zxing_reader.wasm` to `web/public/zxing/`; the sha256 test fails until you do.

## Work log

- 2026-12-19 · agent-a34d · zxing-wasm ponyfill replaces @zxing/browser as camera fallback; self-hosted wasm
