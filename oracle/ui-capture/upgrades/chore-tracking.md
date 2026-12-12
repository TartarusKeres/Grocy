# /choretracking

- Legacy: `ChoresController::TrackChoreExecution`
- Blade view: `views/choretracking.blade.php`
- View JS: `public/viewjs/choretracking.js`
- Release: B3 (owner P5-16). ADR-011: userfields ignored.
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Title "Chore tracking".
- Chore picker (`Grocy.Components.ChoreCard` shows the selected chore's card) with "You have to select a chore".
- Tracked time picker (`DateTimePicker`), "A date is required" validation.
- Buttons: OK (track execution), Skip (track as skipped, `skipped=1`).
- Userfields form (ignored by ADR-011).

## Query parameters
- `chore=<id>`: pre-selects the chore (used from the overview's "Track chore execution now").
- Other parameters: none read by the view JS beyond the chore.

## API used
- `POST chores/{id}/execute` with `tracked_time` and `skipped`; `GET objects/chores/{id}` for the card.
- `POST chores/executions/{id}/undo` is not on this page; undo lives on the journal.

## Keyboard
- Enter in the form input submits the form.
