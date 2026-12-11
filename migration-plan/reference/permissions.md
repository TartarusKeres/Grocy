# Permissions

Source: `controllers/Users/User.php` (constants) and the `permission_hierarchy` seed rows (migration `0110.sql`). Resolution: the recursive view `permission_tree` → `user_permissions_resolved`. Owner of the resolution logic: P1-09. Owner of permission administration: P2-01.

A user holding a permission implicitly holds every permission below it in the tree.

```text
ADMIN (1)
├── USERS (2)
│   └── USERS_CREATE (3)
│       └── USERS_EDIT (4)
│           └── USERS_READ (5)
├── USERS_EDIT_SELF (6)
├── STOCK (7)
│   ├── STOCK_PURCHASE (15)
│   ├── STOCK_CONSUME (16)
│   ├── STOCK_INVENTORY (17)
│   ├── STOCK_TRANSFER (18)
│   ├── STOCK_OPEN (19)
│   └── STOCK_EDIT (20)
├── SHOPPINGLIST (8)
│   ├── SHOPPINGLIST_ITEMS_ADD (21)
│   └── SHOPPINGLIST_ITEMS_DELETE (22)
├── RECIPES (9)
│   └── RECIPES_MEALPLAN (23)
├── CHORES (10)
│   ├── CHORE_TRACK_EXECUTION (24)
│   └── CHORE_UNDO_EXECUTION (25)
├── BATTERIES (11)
│   ├── BATTERIES_TRACK_CHARGE_CYCLE (26)
│   └── BATTERIES_UNDO_CHARGE_CYCLE (27)
├── TASKS (12)
│   ├── TASKS_UNDO_EXECUTION (28)
│   └── TASKS_MARK_COMPLETED (29)
├── EQUIPMENT (13)
├── CALENDAR (14)
└── MASTER_DATA_EDIT (30)
```

## Where permissions are checked

- **API.** See the Permissions column of [api-endpoints.md](api-endpoints.md). Generic entity endpoints map the entity to a permission:
  - `shopping_list`, `shopping_lists` → `SHOPPINGLIST_ITEMS_ADD` / `SHOPPINGLIST_ITEMS_DELETE`
  - `recipes*` → `RECIPES`
  - `meal_plan` → `RECIPES_MEALPLAN`
  - `equipment` → `EQUIPMENT`
  - deleting `api_keys` is always allowed
  - everything else → `MASTER_DATA_EDIT`
- **UI.** Controllers and Blade views use `User::HasPermissions()` and the `$permissions` array passed to the layout. The menu hides entries, buttons are disabled, and pages render 403. Each Phase 5 WP must read its legacy controller and Blade view for the exact checks. P8-04 verifies coverage automatically.
- **Defaults.** New users get `DEFAULT_PERMISSIONS` from the config (default: `ADMIN`).
- The ids are fixed and referenced by `user_permissions.permission_id`. They must be preserved (bootstrap P2-21, importer P7-01).
