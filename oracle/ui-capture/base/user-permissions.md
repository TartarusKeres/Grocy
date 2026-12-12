# /user/{userId}/permissions

- Legacy: `UsersController::PermissionList`
- Blade view: `views/userpermissions.blade.php`
- View JS: `public/viewjs/userpermissions.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Checklist of permissions with the user's current state (exact grouping to be checked in the runner).

## Actions
- Toggle checkboxes; save posts the changed set of permissions.
