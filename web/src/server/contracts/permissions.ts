import "server-only";

/**
 * Permission names and the fixed permission tree (frozen after GATE-1).
 *
 * Source: `controllers/Users/User.php` (`PERMISSION_*` constants) and the `permission_hierarchy`
 * seed rows of `migrations/0110.sql`. The ids are referenced by `user_permissions.permission_id`
 * and must never change (bootstrap P2-21, importer P7-01). Resolution (a permission implies every
 * permission below it) is implemented by P1-09.
 */
export const PERMISSION = {
  ADMIN: "ADMIN",
  BATTERIES: "BATTERIES",
  BATTERIES_TRACK_CHARGE_CYCLE: "BATTERIES_TRACK_CHARGE_CYCLE",
  BATTERIES_UNDO_CHARGE_CYCLE: "BATTERIES_UNDO_CHARGE_CYCLE",
  CALENDAR: "CALENDAR",
  CHORES: "CHORES",
  CHORE_TRACK_EXECUTION: "CHORE_TRACK_EXECUTION",
  CHORE_UNDO_EXECUTION: "CHORE_UNDO_EXECUTION",
  EQUIPMENT: "EQUIPMENT",
  MASTER_DATA_EDIT: "MASTER_DATA_EDIT",
  RECIPES: "RECIPES",
  RECIPES_MEALPLAN: "RECIPES_MEALPLAN",
  SHOPPINGLIST: "SHOPPINGLIST",
  SHOPPINGLIST_ITEMS_ADD: "SHOPPINGLIST_ITEMS_ADD",
  SHOPPINGLIST_ITEMS_DELETE: "SHOPPINGLIST_ITEMS_DELETE",
  STOCK: "STOCK",
  STOCK_CONSUME: "STOCK_CONSUME",
  STOCK_EDIT: "STOCK_EDIT",
  STOCK_INVENTORY: "STOCK_INVENTORY",
  STOCK_OPEN: "STOCK_OPEN",
  STOCK_PURCHASE: "STOCK_PURCHASE",
  STOCK_TRANSFER: "STOCK_TRANSFER",
  TASKS: "TASKS",
  TASKS_MARK_COMPLETED: "TASKS_MARK_COMPLETED",
  TASKS_UNDO_EXECUTION: "TASKS_UNDO_EXECUTION",
  USERS: "USERS",
  USERS_CREATE: "USERS_CREATE",
  USERS_EDIT: "USERS_EDIT",
  USERS_EDIT_SELF: "USERS_EDIT_SELF",
  USERS_READ: "USERS_READ",
} as const;

/** One of the 30 legacy permission names, for example `"STOCK_CONSUME"`. */
export type PermissionName = (typeof PERMISSION)[keyof typeof PERMISSION];

/** A row of the legacy `permission_hierarchy` table. */
export interface PermissionHierarchyEntry {
  readonly id: number;
  readonly name: PermissionName;
  /** Parent permission id; holding the parent implies holding this permission. */
  readonly parent: number | null;
}

/** The 30 seed rows of `permission_hierarchy`, in id order (as created by `migrations/0110.sql`). */
export const PERMISSION_HIERARCHY: readonly PermissionHierarchyEntry[] = [
  { id: 1, name: "ADMIN", parent: null },
  { id: 2, name: "USERS", parent: 1 },
  { id: 3, name: "USERS_CREATE", parent: 2 },
  { id: 4, name: "USERS_EDIT", parent: 3 },
  { id: 5, name: "USERS_READ", parent: 4 },
  { id: 6, name: "USERS_EDIT_SELF", parent: 1 },
  { id: 7, name: "STOCK", parent: 1 },
  { id: 8, name: "SHOPPINGLIST", parent: 1 },
  { id: 9, name: "RECIPES", parent: 1 },
  { id: 10, name: "CHORES", parent: 1 },
  { id: 11, name: "BATTERIES", parent: 1 },
  { id: 12, name: "TASKS", parent: 1 },
  { id: 13, name: "EQUIPMENT", parent: 1 },
  { id: 14, name: "CALENDAR", parent: 1 },
  { id: 15, name: "STOCK_PURCHASE", parent: 7 },
  { id: 16, name: "STOCK_CONSUME", parent: 7 },
  { id: 17, name: "STOCK_INVENTORY", parent: 7 },
  { id: 18, name: "STOCK_TRANSFER", parent: 7 },
  { id: 19, name: "STOCK_OPEN", parent: 7 },
  { id: 20, name: "STOCK_EDIT", parent: 7 },
  { id: 21, name: "SHOPPINGLIST_ITEMS_ADD", parent: 8 },
  { id: 22, name: "SHOPPINGLIST_ITEMS_DELETE", parent: 8 },
  { id: 23, name: "RECIPES_MEALPLAN", parent: 9 },
  { id: 24, name: "CHORE_TRACK_EXECUTION", parent: 10 },
  { id: 25, name: "CHORE_UNDO_EXECUTION", parent: 10 },
  { id: 26, name: "BATTERIES_TRACK_CHARGE_CYCLE", parent: 11 },
  { id: 27, name: "BATTERIES_UNDO_CHARGE_CYCLE", parent: 11 },
  { id: 28, name: "TASKS_UNDO_EXECUTION", parent: 12 },
  { id: 29, name: "TASKS_MARK_COMPLETED", parent: 12 },
  { id: 30, name: "MASTER_DATA_EDIT", parent: 1 },
];

const PERMISSION_NAMES: ReadonlySet<string> = new Set(Object.values(PERMISSION));

/** True when `value` is one of the legacy permission names. */
export function isPermissionName(value: string): value is PermissionName {
  return PERMISSION_NAMES.has(value);
}
