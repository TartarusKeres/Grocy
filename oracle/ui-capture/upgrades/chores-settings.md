# /choressettings

- Legacy: `ChoresController::ChoresSettings`
- Blade view: `views/choressettings.blade.php`
- View JS: `public/viewjs/choressettings.js`
- Release: B3 (owner P5-16).
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Title "Chores settings". Group "Chores overview":
  - Due soon days (`chores_due_soon_days`): hint "Set to 0 to hide due soon filters/highlighting".
  - "Swap track next schedule / track now buttons" (`chores_overview_swap_tracking_buttons`).
- "OK" button saves each setting as a user setting.

## User settings written
- `chores_due_soon_days`, `chores_overview_swap_tracking_buttons`.
