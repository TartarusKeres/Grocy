# /user/{userId}/permissions

- Legacy: `UsersController::PermissionList`
- Blade view: `views/userpermissions.blade.php` (rows from `components/userpermission_select`)
- View JS: `public/viewjs/userpermissions.js`
- Owner: P5-02. ADR-011: the Batteries, Tasks, Equipment and Calendar permissions belong to dropped features; the legacy page still lists them.
- Source: code (view, view JS, controller). Permission tree and states checked on the runner for user 1.

## Layout
- Title "Permissions" with the user name (runner: "Permissions User Demo User"); one Save button.
- Nested checkbox tree (permission id in brackets), as rendered:
  - All permissions / ADMIN (1)
    - User management / USERS (2): Create users (3) > Edit users, including passwords (4) > Show users (5) nested in that order (3 contains 4 contains 5); Edit own user data / change own password (6)
    - Stock / STOCK (7): Purchase (15), Consume (16), Inventory (17), Transfer (18), Open products (19), Edit stock entries (20)
    - Shopping list / SHOPPINGLIST (8): Add items (21), Remove items (22)
    - Recipes (9): Meal plan (23)
    - Chores (10): Track execution (24), Undo execution (25)
    - Batteries (11) (26, 27), Tasks (12) (28, 29), Equipment (13), Calendar (14): dropped features
    - Edit master data / MASTER_DATA_EDIT (30)

## Behaviour
- Ticking a parent ticks and disables all its children (`check_hierachy`); unticking enables them again but does not untick them. On load, children of a ticked parent are ticked and disabled (runner: the demo user has ADMIN, so all 29 others show ticked and disabled).
- Save sends only ticked, non-disabled ids: `PUT users/{id}/permissions` with `permissions: [ids]`; toast "Permissions saved"; error toast with the server message.
- Editing your own user: unticking ADMIN asks "Are you sure you want to remove full permissions for yourself?" (No restores the tick).
