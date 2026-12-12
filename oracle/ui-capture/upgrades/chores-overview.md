# /choresoverview

- Legacy: `ChoresController::Overview`
- Blade view: `views/choresoverview.blade.php`
- View JS: `public/viewjs/choresoverview.js`
- Release: B3 (owner P5-16). ADR-011: userfield columns and "Print Chore Grocycode on label printer" are dropped.
- Source: code (view, view JS, controller). Layout, filters, menus and dialogs checked on the runner. Screenshot: `screens/choresoverview.png`.

## Layout
- Title "Chores overview", button Journal (→ `/choresjournal`).
- Status messages, each a clickable filter (runner: "1 chore is overdue to be done", "2 chores are due to be done today", "4 chores are due to be done within the next 5 days", "1 chore is assigned to me"). The due-soon message is hidden when `chores_due_soon_days` is 0; the assigned-to-me message needs the assignments feature. The counts come from `GET chores` in the browser.
- Filters: Search, Status (All / Overdue / Due today / Due soon; Due soon only when due soon days > 0), Assignment (users), Clear filter.
- Table: Chore (click → chore card dialog), Next estimated tracking (date and relative time; clock icon "Rescheduled"), Last tracked, Assigned to (icon "Reassigned"); hidden status and user columns. Sorted by next estimated tracking. Row colours: overdue red, due today blue, due soon yellow.
- Row buttons: green play "Track next chore schedule", grey "Skip next chore schedule" (disabled for period type manually). Menu: Track chore execution now, Reschedule next execution, Chore overview (chore card dialog), Chore journal (`/choresjournal?embedded&chore=<id>` in a dialog), Edit chore (`/chore/{id}`), Download Chore Grocycode.
- `chores_overview_swap_tracking_buttons` swaps the play button and the first menu item.

## Behaviour
- Tracking here posts at once, without a dialog: `POST chores/{id}/execute` with `skipped` and `tracked_time` = the next estimated time (track next, skip) or now (track now); date only for date-only chores. The row updates in place (colour, times, assignee), toast "Tracked execution of chore %1$s on %2$s".

## Dialogs
- Reschedule next execution (`#reschedule-chore-modal`, subtitle the chore name): Next estimated tracking (date or date-time), Assigned to (user picker). Buttons Reset (clears the reschedule), Cancel, OK. Saves `PUT objects/chores/{id}` (`rescheduled_date`, `rescheduled_next_execution_assigned_to_user_id`), then `POST chores/executions/calculate-next-assignments`, then reloads.
- Chore card: tracked count, average execution frequency, last tracked, last done by; links Chore journal and Edit chore.

## Query parameters
- `user=<id>`: preselects the Assignment filter; written back when the filter changes.

## User settings read
- `chores_due_soon_days` (default 5, read by the server), `chores_overview_swap_tracking_buttons` (default off).
