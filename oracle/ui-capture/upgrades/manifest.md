# /manifest

- Legacy: `SystemController::Manifest`
- Blade view: none (JSON response)
- View JS: none
- Release: B5 (owner P6-01). ADR-011: client-side label-printer webhook execution dropped (not part of this route).
- Source: static read of `controllers/SystemController.php` (P0-04b). No screenshot.

## Behaviour
- Input: query parameter `data`, base64 of `<version>#<start_url>`.
- Output: JSON web app manifest with
  - `name` and `short_name`: `Grocy <version>`,
  - `icons`: `./img/icon-1024.png` (1024x1024, PNG),
  - `start_url`: the second part of the data,
  - `background_color` and `theme_color`: `#333131`,
  - `display`: `standalone`.
- Content-Type `application/json`. No session needed beyond the route's middleware.

## Keyboard
- Not applicable.
