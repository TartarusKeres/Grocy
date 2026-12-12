# /chores

- Legacy: `ChoresController::ChoresList`
- Blade view: `views/chores.blade.php`
- View JS: `public/viewjs/chores.js`
- Release: B3 (owner P5-16). ADR-011: "Configure userfields" button dropped.
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Title "Chores". Toolbar: Add, search, "Show disabled" toggle, "Clear filter", table options.
- Table: Name, Period type, Description. Row actions: Edit this item, Delete this item, Merge.

## Dialogs
- "Merge chores" modal (`#merge-chores-modal`): "Chore to keep" and "Chore to remove" selects. Hint "After merging, this chore will be kept". Saves via `POST chores/{keep}/merge/{remove}`, then reloads.
- Confirm dialog before delete.

## Query parameters
- `include_disabled`: shows disabled chores.

## Keyboard
- No shortcuts.
