# /choresoverview

- Legacy: `ChoresController::Overview`
- Blade view: `views/choresoverview.blade.php`
- View JS: `public/viewjs/choresoverview.js`
- Release: B3 (owner P5-16). ADR-011: userfields, battery and calendar references ignored; "Print on label printer" dropped.
- Source: static read of the view and JS (P0-04b). Screenshot: `screens/choresoverview.png` (demo fixture, desktop).

## Visible sections
- Title "Chores overview". Toolbar: "Journal" (link to `/choresjournal`), search, status filter (All, Overdue, Due today, Due soon), assignment (user) filter, "Clear filter".
- Table (`table options`): Chore, Next estimated tracking, Last tracked, Assigned to. Hidden helper columns: status, assigned user id.
- Row actions: Track chore execution now, Track next chore schedule, Skip next chore schedule, Reschedule next execution, Chore overview (opens the chore's detail dialog, data-chore-id), Chore journal (opens `/choresjournal?embedded&chore=<id>` in a dialog), Edit chore (`/chore/{id}`), Download Grocycode.
- Tracking buttons swap order when `chores_overview_swap_tracking_buttons` is set.

## Dialogs
- "Reschedule next execution" modal (`#reschedule-chore-modal`): date picker, saves via `POST chores/executions/calculate-next-assignments` and `PUT objects/chores/{id}`.
- Tracking a chore with an assignment type shows a user picker (`UserPicker`) before `POST chores/{id}/execute`.

## Query parameters
- `user=<id>`: pre-selects the assignment filter.

## User settings read
- `chores_overview_swap_tracking_buttons`.
- `stock_decimal_places_amounts` (amounts of consumed products).
- Due soon threshold: `chores_due_soon_days` (set on the chores settings page).

## Keyboard
- No global shortcuts.
