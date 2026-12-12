# /chores

- Legacy: `ChoresController::ChoresList`
- Blade view: `views/chores.blade.php`
- View JS: `public/viewjs/chores.js`
- Release: B3 (owner P5-16). ADR-011: the "Configure userfields" button and userfield columns are dropped.
- Source: code, checked on the runner. No screenshot.

## Layout
- Title "Chores"; buttons Add (→ `/chore/new`) and Configure userfields (dropped).
- Filters: Search, "Show disabled" checkbox, Clear filter.
- Table: Name, Period type (translated, e.g. Weekly, Hourly), Description. Disabled chores are muted. Row buttons Edit and Delete; menu Merge.

## Dialogs
- Merge chores (`#merge-chores-modal`): "Chore to keep" (preset to the row's chore; tooltip "After merging, this chore will be kept"), "Chore to remove" (tooltip: all occurrences are replaced by the kept chore). OK calls `POST chores/{keep}/merge/{remove}`, then reloads `/chores`.
- Confirm "Are you sure you want to delete chore "%s"?", then `DELETE objects/chores/{id}`.

## Query parameters
- `include_disabled`: the server includes inactive chores; the checkbox shows it. Toggling the checkbox reloads with or without it.
- Clear filter unticks "Show disabled" without reloading, so disabled chores stay listed (legacy quirk).
