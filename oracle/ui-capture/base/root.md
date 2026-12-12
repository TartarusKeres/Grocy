# /

- Legacy: `SystemController::Root`; no Blade view.
- Owner: P1-13.
- Source: code (controller). Redirect checked on the runner.

## Behaviour
- Redirects to the entry page from `GROCY_ENTRY_PAGE` (default `stock`): `/stockoverview`, `/shoppinglist`, `/recipes`, `/choresoverview` and so on, each only when its feature flag is on; falls back to `/stockoverview`. Runner: `/stockoverview`.
- Legacy also ran the database migration and, in dev/demo mode, demo data population here. Both are dropped (ADR-011 drops demo mode; migrations are not a page concern).
- Needs a session; without one the redirect goes to `/login`.
