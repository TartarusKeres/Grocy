# /login

- Legacy: `LoginController::LoginPage / ProcessLogin`
- Blade view: `views/login.blade.php`
- View JS: `public/viewjs/login.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Username and Password fields (labels "Username", "Password").
- Sign-in button. Form posts to `/login`.

## Query parameters
- `invalid=true`: shows the invalid-credentials message (`login.js`).

## Behaviour
- Successful login redirects to the stock overview (or the requested page).
- Failed login redirects back here with `invalid=true`.
