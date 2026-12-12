# /chore/{choreId}

- Legacy: `ChoresController::ChoreEditForm`
- Blade view: `views/choreform.blade.php`
- View JS: `public/viewjs/choreform.js`
- Release: B3 (owner P5-16). ADR-011: userfields and "Print on label printer" dropped. `/chore/new` creates a chore.
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Title "Create chore" or "Edit chore".
- Fields: Name (required), Active (checkbox), Description, Period type (select; the sub-fields change with it, e.g. Monday-Sunday checkboxes for weekly), Assignment type (select, "An assignment type is required"; "Assign to" users required by types that need them), Track date only, Due date rollover, Consume product on chore execution (ProductPicker and amount).
- Save button.
- Grocycode panel: download only (label printing dropped).

## API used
- `POST objects/chores`, `PUT objects/chores/{id}`; `POST chores/executions/calculate-next-assignments` to preview the next due date and assignee; `GET objects/chores_log?limit=1` to show last tracking.

## Keyboard
- Enter in an input submits the form.
