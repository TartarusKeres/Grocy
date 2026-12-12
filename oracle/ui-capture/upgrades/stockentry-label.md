# /stockentry/{entryId}/label

- Legacy: `StockController::StockEntryGrocycodeLabel`
- Blade view: `views/stockentrylabel.blade.php` (a standalone HTML page, not the app layout)
- View JS: none
- Release: B4 (owner P2-19b). ADR-011 drops label/thermal printer integration; this page is plain HTML printed by the browser and stays with P2-19b.
- Source: code, checked on the runner (`/stockentry/1/label`). No screenshot.

## Content
- No app shell, navigation or scripts. Page title: the product name.
- The stock entry's Grocycode image (`/stockentry/{id}/grocycode?size=100`), floated left, max height 25 px (a comment says the larger source prints sharper).
- The product name in bold (20 px).
- "DD: <best before date>", only with the best-before-date feature flag.
- Roboto font from the frontend packages.
- Runner, entry 1: title "Gummy bears", text "Gummy bears DD: 2026-07-14".

## Linked from
- Stock entries page, row menu "Open stock entry label in new window" (opens a new tab; shown whether or not the label printer feature is on).

## Behaviour
- Unknown entry id: still HTTP 200, with an empty title, "DD:" and a broken image (no 404).
- Needs a session like every UI route; without one it redirects to `/login`.

## Query parameters
- None.
