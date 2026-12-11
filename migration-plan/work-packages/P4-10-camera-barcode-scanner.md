# P4-10 · Camera barcode scanner

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M (about one session) |
| Depends on | [P1-13](P1-13-design-system-application-shell.md) |
| Unblocks | [P4-04](P4-04-product-picker-barcode-workflows.md), [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Scan barcodes with the device camera.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/barcode-scanner/**`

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
