# /login

- Legacy: `LoginController::LoginPage` (GET), `LoginController::ProcessLogin` (POST), `views/login.blade.php`, `public/viewjs/login.js`
- Owner: P5-01. ADR-011: LDAP and the reverse-proxy and disabled-auth modes are dropped.
- Source: code (view, view JS, controller). Redirects, error message, Enter key and session cookie checked on the runner.

## Layout
- Title "Login" (plain layout, no menu): Username, Password, checkbox "Remember Me", button OK, a hidden error line.
- Username is focused on load.

## Behaviour
- OK (and Enter in either input, which fires the button click) base64-encodes the password into a hidden field (`password_base64`) and submits `POST /login` as a normal form post.
- Success: redirect to `/`, which redirects to the entry page (runner: `/stockoverview`; see `root.md`). Legacy does not return to the page you were redirected from.
- Failure: redirect to `/login?invalid=true`; the page shows "Invalid credentials, please try again".
- An unauthenticated request to any UI route redirects to `/login`. Opening `/login` while logged in stays on the login page (no redirect).
- Session: cookie `grocy_session_access_token` (session cookie in the runner); "Remember Me" additionally creates a `remember_me` token (see the sessions page).
