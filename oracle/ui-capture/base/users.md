# /users

- Legacy: `UsersController::UsersList`
- Blade view: `views/users.blade.php`
- View JS: `public/viewjs/users.js`
- Owner: P5-02. ADR-011: the "Configure userfields" button and userfield columns are dropped.
- Source: code (view, view JS, controller). Layout, row buttons, links and the delete confirm checked on the runner (`demo`, fixed clock).

## Layout
- Title "Users"; button Add (→ `/user/new`); Search input and Clear filter button.
- Table: Username, First name, Last name; the first column holds the row buttons and the table-options (eye) menu. Sorted by Username. Runner: 4 users (Demo User, Demo User 2 to 4).
- Row buttons: Configure user permissions (lock, → `/user/{id}/permissions`), Manage user sessions (→ `/user/{id}/sessions`), Edit (→ `/user/{id}`), Delete. The permissions and sessions buttons are hidden for embedded installs or disabled auth (not relevant to the new app).

## Behaviour
- Delete is disabled for the logged-in user. Others: confirm "Are you sure you want to delete user "%s"?" (No / Yes), then `DELETE users/{id}` and reload `/users`. Errors are only logged to the console (legacy quirk, no toast).
- Search: the value `all` clears the search (legacy quirk, same on all lists).
