# /manifest

- Legacy: `SystemController::Manifest`
- Blade view: none (JSON response)
- View JS: none
- Release: B5 (owner P6-01). ADR-011 drops client-side label-printer webhooks in P6-01; this route is not affected.
- Source: code, checked on the runner with a logged-in session. No screenshot.

## Linked from
- Every page of the app layout: `<link rel="manifest" href="/manifest?data=<base64 of '<page title>#<current URL>'>">` (`views/layout/default.blade.php`).

## Behaviour
- `data` is base64 of `<title>#<start URL>`. The first part is the page title, not a version number.
- Response `application/json`:
  - `name` and `short_name`: `Grocy <title>`;
  - `icons`: one entry, `./img/icon-1024.png`, `1024x1024`, `image/png`;
  - `start_url`: the second part of `data`;
  - `background_color` and `theme_color`: `#333131`;
  - `display`: `standalone`.
- Without `data`: still 200, with `name` "Grocy " and `start_url` null.
- Needs a session like every UI route; without one it redirects to `/login`.

## Keyboard
- Not applicable.
