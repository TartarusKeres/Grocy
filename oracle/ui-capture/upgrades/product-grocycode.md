# /product/{productId}/grocycode

- Legacy: `StockController::ProductGrocycodeImage`
- Blade view: none (image response)
- View JS: none
- Release: B4 (owner P2-19b). `reference/ui-routes.md` still names P2-19, which was split into P2-19a and P2-19b.
- Source: code, checked on the runner with a logged-in session. No screenshot.

## Code
- `grcy:p:<productId>`

## Behaviour (shared `GrocycodeTrait::ServeGrocycodeImage`)
- PNG of the Grocycode string: a DataMatrix when the `GROCYCODE_TYPE` setting is `2D` (the default), otherwise a Code 128 barcode.
- `size=<px>`: DataMatrix edge length (runner default 100×100, `size=60` gives 60×60); for Code 128 it is the bar height.
- `download` (any value): `application/octet-stream` with `Content-Disposition: attachment; filename=Grocycode.png`. Otherwise `image/png`. Always `Cache-Control: no-cache`.
- No existence check: an unknown id still returns HTTP 200 with a code.
- Needs a session like every UI route; without one it redirects to `/login` (the API key header does not work here).

## Used by
- Product form Grocycode panel (`?size=60`) and its Download link.
- Products list (`?size=25`).
- "Download Product Grocycode" in the stock overview and stock journal row menus.

## Runner
- `/product/1/grocycode` 100×100 PNG; `?size=60` 60×60; `?download=true` attachment; `/product/99999/grocycode` 200 PNG.
