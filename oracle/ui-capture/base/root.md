# /

- Legacy: `SystemController::Root`
- Blade view: none
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Behaviour
- Runs the database migration, then (dev/demo/prerelease mode only) populates demo data.
- Redirects to the user's entry page (`GetEntryPageRelative`, a user setting).
- No visible content of its own.
