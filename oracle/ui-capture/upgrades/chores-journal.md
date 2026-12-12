# /choresjournal

- Legacy: `ChoresController::Journal`
- Blade view: `views/choresjournal.blade.php`
- View JS: `public/viewjs/choresjournal.js`
- Release: B3 (owner P5-16).
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Title "Chores journal". Toolbar: search, chore filter (All or one chore), "Date range", "Clear filter".
- Table (`table options`): Chore, Tracked time, Scheduled tracking time, Time of tracking, Done by. Status cells: "Skipped", "Unknown", "Undone on <time>" for undone executions.
- Row action: "Undo chore execution" (`POST chores/executions/{id}/undo`).

## Query parameters
- `chore=<id>`: pre-filters to one chore.
- `months=<n>`: date range in months.
- `embedded`: renders without page chrome (used in the overview's dialog).

## Keyboard
- No shortcuts.
