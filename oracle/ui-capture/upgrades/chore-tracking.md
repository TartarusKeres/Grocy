# /choretracking

- Legacy: `ChoresController::TrackChoreExecution`
- Blade view: `views/choretracking.blade.php`
- View JS: `public/viewjs/choretracking.js`
- Release: B3 (owner P5-16). ADR-011: userfields are ignored.
- Source: code. Fields and the missing `chore` parameter checked on the runner. No screenshot.

## Layout
- Title "Chore tracking".
- Chore: combobox of active chores with a barcode icon ("You have to select a chore").
- Tracked time: date-time picker, starts at now; switches to date only for date-only chores ("A date is required").
- Done by: user picker preset to the current user (a hidden field when the assignments feature is off).
- Buttons OK and Skip. Skip is disabled for period type manually.
- The chore card of the selected chore below the form (links Edit chore, Chore journal).

## Behaviour
- Save: `POST chores/{id}/execute` with `tracked_time`, `done_by`, `skipped`. Success toast "Tracked execution of chore %1$s on %2$s" with an Undo button (`POST chores/executions/{id}/undo`). The form then clears for the next chore.
- A scanned or typed Grocycode `grcy:c:<id>` selects that chore (barcode scanner target `@chorepicker`; camera scan button).

## Query parameters
- None. `?chore=<id>` is not read: on the runner nothing is preselected.

## Keyboard
- Enter in an input submits as OK.
