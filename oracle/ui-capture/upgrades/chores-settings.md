# /choressettings

- Legacy: `ChoresController::ChoresSettings`
- Blade view: `views/choressettings.blade.php`
- View JS: `public/viewjs/choressettings.js` (only loads the current values)
- Release: B3 (owner P5-16).
- Source: code, checked on the runner. No screenshot.

## Layout
- Title "Chores settings"; heading "Chores overview".
- Due soon days (`chores_due_soon_days`, number, min 0, hint "Set to 0 to hide due soon filters/highlighting").
- "Swap track next schedule / track now buttons" (`chores_overview_swap_tracking_buttons`).
- "OK" is a link back to `/choresoverview`. It does not save anything.

## Behaviour
- Each control saves itself when it changes (shared `user-setting-control` handler, `SaveUserSetting`).
