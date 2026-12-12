# /usersettings

- Legacy: `UsersController::UserSettings`
- Blade view: `views/usersettings.blade.php`
- View JS: `public/viewjs/usersettings.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Language select (label "Language") and other per-user preferences rendered by the view.

## Behaviour
- Changing a setting saves it immediately for the current user.
