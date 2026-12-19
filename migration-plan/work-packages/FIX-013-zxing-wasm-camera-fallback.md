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

- [ ] Add `barcode-detector`; remove `@zxing/browser` if nothing else imports it (`@zxing/library` stays while other code uses it).
- [ ] Engine: native detector first; otherwise the ponyfill with the same formats; one detect loop for both.
- [ ] Serve the zxing reader `.wasm` from `public/zxing/` and point the ponyfill at it (respect the base path).
- [ ] Tests: engine unit tests for both paths; e2e camera scan on /barcodescannertesting and /scan.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] No request to a third-party host when scanning.

## Notes & pitfalls

- Record the library choice with `mp decide`.

## Handoff notes

## Work log
