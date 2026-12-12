# /logout

- Legacy: `LoginController::Logout`
- Blade view: none
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Behaviour
- Ends the session cookie and redirects to `/login`. No page content.
