# Legacy UI capture: upgrade releases (P0-04b)

Notes for the legacy routes whose owner WP is in an upgrade release (B1–B5). The route index is in [../README.md](../README.md#upgrade-routes-b1b5-p0-04b); the note format is the same as `../base/`.

## How the notes were made

- Code: the Blade view, the view JS and the controller method of each route (several pages read query parameters on the server), plus the shared components they include.
- Runner: every page was loaded on the `demo` fixture (`reset.sh demo 8111`, user `Demo User` / `admin`) with the browser clock fixed at the runner's instant (2026-01-15 12:00 UTC). Visible sections, filters, menus, dialogs, Grocycode images and the keyboard behaviour called out in the notes were checked there. Each note's Source line says what was checked.
- ADR-011: dropped buttons on kept pages ("Configure userfields", "Print … on label printer") are named in the notes as dropped. The demo runner has the label printer feature off, so those buttons do not appear on it.

## Screenshots

`screens/`: recipes overview, recipe form (recipe 1 "Pizza"), meal plan (fixture week, `?start=2026-01-11`) and chores overview. Desktop, 1440 px wide.

```bash
oracle/legacy-runner/reset.sh demo 8111
ORACLE_BASE_URL=http://127.0.0.1:8111 ORACLE_USER="Demo User" ORACLE_PASSWORD=admin \
  node --experimental-strip-types oracle/ui-capture/upgrades/capture-fixed-clock.ts \
  oracle/ui-capture/upgrades/screens /recipes /recipe/1 "/mealplan?start=2026-01-11" /choresoverview
```

- `capture-fixed-clock.ts` is `../capture.ts` with the browser clock pinned to `ORACLE_NOW` (default 2026-01-15 12:00:00, UTC only). Without it, the meal plan opens on the real current week (empty) and relative times read "a year ago".
- Files over 150 KB were reduced to a 128-colour palette with Pillow `quantize`, as in `../base/`.
- Reset the runner before capturing: saving forms (for example Enter in the chore form) changes the data.

## Running the runner here

- `dockerd` has to be started in the sandbox first. The local PHP (8.3) is too old for the runner's local mode, which needs 8.5.
- UI routes need a logged-in session; the API key header only works under `/api`.
