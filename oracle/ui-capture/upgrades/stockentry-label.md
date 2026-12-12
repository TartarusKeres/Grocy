# /stockentry/{entryId}/label

- Legacy: `StockController::StockEntryGrocycodeLabel`
- Blade view: `views/stockentrylabel.blade.php`
- View JS: none (static HTML page, no script)
- Release: B4 (owner P2-19b). ADR-011: label/thermal printing dropped; this page is kept only as a plain printable page (no printer webhook).
- Source: static read of the view (P0-04b). No screenshot.

## Visible content
- A plain HTML page (no app shell, no navigation). Title is the product name.
- The Grocycode image of the stock entry (`/stockentry/{id}/grocycode?size=100`), floated left.
- The product name in bold (20 px).
- "DD: <best before date>" line, only when the best-before tracking feature flag is on.
- Styles: Roboto font from the packages folder; image max height 25 px.

## Query parameters
- None.

## Behaviour
- Print by the browser (no printer integration). Target routes must keep the page printable; the Grocycode image comes from P2-19.

## Keyboard
- None.
