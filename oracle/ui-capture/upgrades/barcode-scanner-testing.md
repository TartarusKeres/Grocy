# /barcodescannertesting

- Legacy: `SystemController::BarcodeScannerTesting`
- Blade view: `views/barcodescannertesting.blade.php`
- View JS: `public/viewjs/barcodescannertesting.js`
- Release: B4 (owner P4-10). Moved in from P5-01 (see P4-10 Scope changes).
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Title "Barcode scanner testing".
- "Expected barcode" field (`Expected barcode`).
- "Scan field" input that receives barcode-scanner input (keyboard wedge or camera).
- "Scanned barcodes" list. Each scan is shown with a Hit or Miss result against the expected barcode.
- Counters for Hit and Miss.

## Query parameters
- `barcode=<code>`: pre-fills the expected barcode.

## Keyboard
- A keydown handler on the scan field: a scan ends with Enter, so the scanned value is evaluated and reset.
