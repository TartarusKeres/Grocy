# /choresjournal

- Legacy: `ChoresController::Journal`
- Blade view: `views/choresjournal.blade.php`
- View JS: `public/viewjs/choresjournal.js`
- Release: B3 (owner P5-16). ADR-011: userfield columns are dropped.
- Source: code, checked on the runner. No screenshot.

## Layout
- Title "Chores journal".
- Filters: Search, Chore (All and the active chores), Date range (1 month, 6 months, 1 year (default), 2 years, All), Clear filter.
- Table: Undo chore execution button, Chore, Tracked time, Scheduled tracking time, Time of tracking (hidden by default), Done by ("Unknown" when empty). Sorted by tracked time, newest first.
- Row styles: undone rows muted with the name struck through and "Undone on <time>"; skipped rows italic with "Skipped"; rows tracked later than scheduled are red.

## Behaviour
- Changing Chore or Date range reloads the page with `chore` / `months`.
- Clear filter sets the date range to 2 years (not the 1-year default) and keeps the chore filter when embedded.
- Undo: `POST chores/executions/{id}/undo`, the row updates in place. Legacy bug: the undo button stays enabled afterwards (the code looks for `.undo-stock-booking-button`).

## Query parameters
- `chore=<id>`: server-side filter.
- `months=<n>`: server-side range, default 12; 9999 means all.
- `embedded`: used by the chores overview's journal dialog.
