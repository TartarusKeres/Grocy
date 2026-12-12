# /logout

- Legacy: `LoginController::Logout`; no Blade view.
- Owner: P1-09.
- Source: code (controller). Redirect checked on the runner.

## Behaviour
- GET deletes the access token (and the remember-me token if the cookie exists) and redirects to `/`, which redirects to `/login` because the session is gone. No page content. It is a plain GET link in the header menu ("Logout"), so a prefetch logs the user out (legacy quirk).
