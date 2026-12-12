# /users

- Legacy: `UsersController::UsersList`
- Blade view: `views/users.blade.php`
- View JS: `public/viewjs/users.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Table of users: Username, First name, Last name (and row actions).
- "Add user" button opens `/user/new`.

## Actions
- Row opens the user form. Permissions and sessions pages are reached from the user.
- Delete action (confirmation to be checked in the runner).
