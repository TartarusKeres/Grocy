# /chore/{choreId}

- Legacy: `ChoresController::ChoreEditForm`
- Blade view: `views/choreform.blade.php`
- View JS: `public/viewjs/choreform.js`
- Release: B3 (owner P5-16). ADR-011: userfields and "Print on label printer" are dropped. `/chore/new` creates a chore.
- Source: code. Fields, options and Enter behaviour checked on the runner (`/chore/1`, `/chore/new`). No screenshot.

## Layout
- Title "Create chore" or "Edit chore".
- Name (required), Active (checked by default when creating), Description.
- Period type, in this order: Hourly, Daily, Manually, Monthly, Weekly, Yearly, Adaptive ("A period type is required"). It shows or hides:
  - Period days, relabelled "Day of month" (1–31), for monthly;
  - weekday checkboxes Monday to Sunday for weekly (stored comma-separated in `period_config`);
  - Period interval for hourly, daily, weekly, monthly and yearly;
  - an explanation under it, e.g. "This means the next execution of this chore is scheduled 72 hours after the last execution".
- Start date (date-time; disabled once the chore has been tracked; hint "The start date cannot be changed when the chore was once tracked").
- Assignment type: In alphabetical order, No assignment, Random, Who least did first, with an explanation text. Assign to: multi-select of users, required except for No assignment ("This assignment type requires that at least one is assigned").
- Track date only (tooltip), Due date rollover (tooltip).
- Consume product on chore execution: enables Product (picker with camera scan) and Amount (with the stock unit name).
- Save.
- Edit mode only: Grocycode panel with image (size 60) and Download.

## Behaviour
- `POST objects/chores` or `PUT objects/chores/{id}`, then `POST chores/executions/calculate-next-assignments`, then → `/chores`.

## Query parameters
- None.

## Keyboard
- Enter in an input saves (confirmed on the runner).
