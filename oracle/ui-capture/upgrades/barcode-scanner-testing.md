# /barcodescannertesting

- Legacy: `SystemController::BarcodeScannerTesting`
- Blade view: `views/barcodescannertesting.blade.php`
- View JS: `public/viewjs/barcodescannertesting.js`
- Release: B4 (owner P4-10; moved from P5-01, see P4-10's Scope changes).
- Source: code. Prefill, hit/miss counting and Enter checked on the runner. No screenshot.

## Layout
- Title "Barcode scanner testing".
- Expected barcode (required).
- Scan field (`#scanned_barcode`, a barcode scanner input) and the camera scan button. Both stay disabled until the expected barcode has at least 2 characters.
- "Hit: <n> // Miss: <n>" counters (they flash on change).
- Scanned barcodes: a 30-row list, newest first, green for a hit and red for a miss.

## Behaviour
- Enter or leaving the scan field checks its value against the expected barcode, adds it to the list, then clears and refocuses the scan field.
- Camera scans aimed at `#scanned_barcode` are checked the same way.

## Query parameters
- `barcode=<code>`: fills the expected barcode, enables the scan field and focuses it. Runner: `?barcode=4006381333931`, then scanning that code and "123" gives Hit 1, Miss 1.

## Keyboard
- Enter in the scan field (see Behaviour).
