# /user/{userId}/sessions

- Legacy: `UsersController::SessionList`
- Blade view: `views/managesessions.blade.php`
- View JS: `public/viewjs/managesessions.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Table of sessions: Token type, Token hash, Created, Expires, Last access, Client.

## Actions
- Delete a session (logs that client out).
