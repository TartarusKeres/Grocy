// Owner WP: P5-02
/**
 * The permission tree of `/user/{userId}/permissions` (legacy `userpermissions.blade.php`,
 * `components/userpermission_select.blade.php`, `viewjs/userpermissions.js`). Pure logic: the
 * tree from `uihelper_user_permissions` rows, the legacy `check_hierachy` toggle and the ids
 * the Save button sends.
 */

/** A `uihelper_user_permissions` row (the columns the page reads). */
export interface PermissionRow {
  readonly permission_id: number;
  readonly permission_name: string | null;
  readonly parent: number | null;
  readonly has_permission: unknown;
}

export interface PermissionNode {
  readonly id: number;
  readonly name: string;
  readonly label: string;
  /** Belongs to a feature dropped by ADR-011: not shown, its state is kept on save. */
  readonly dropped: boolean;
  readonly children: readonly PermissionNode[];
}

/** English labels of the permission names (legacy `$__t($perm->permission_name)`). */
export const PERMISSION_LABELS: Readonly<Record<string, string>> = {
  ADMIN: "All permissions",
  USERS: "User management",
  USERS_CREATE: "Create users",
  USERS_EDIT: "Edit users, including passwords",
  USERS_READ: "Show users",
  USERS_EDIT_SELF: "Edit own user data / change own password",
  STOCK: "Stock",
  SHOPPINGLIST: "Shopping list",
  RECIPES: "Recipes",
  CHORES: "Chores",
  BATTERIES: "Batteries",
  TASKS: "Tasks",
  EQUIPMENT: "Equipment",
  CALENDAR: "Calendar",
  STOCK_PURCHASE: "Purchase",
  STOCK_CONSUME: "Consume",
  STOCK_INVENTORY: "Inventory",
  STOCK_TRANSFER: "Transfer",
  STOCK_OPEN: "Open products",
  STOCK_EDIT: "Edit stock entries",
  SHOPPINGLIST_ITEMS_ADD: "Add items",
  SHOPPINGLIST_ITEMS_DELETE: "Remove items",
  RECIPES_MEALPLAN: "Meal plan",
  CHORE_TRACK_EXECUTION: "Track execution",
  CHORE_UNDO_EXECUTION: "Undo execution",
  BATTERIES_TRACK_CHARGE_CYCLE: "Track charge cycle",
  BATTERIES_UNDO_CHARGE_CYCLE: "Undo charge cycle",
  TASKS_UNDO_EXECUTION: "Undo task",
  TASKS_MARK_COMPLETED: "Mark task as completed",
  MASTER_DATA_EDIT: "Edit master data",
};

/** Top-level permissions of features dropped by ADR-011 (their children are dropped too). */
const DROPPED_ROOTS: ReadonlySet<string> = new Set(["BATTERIES", "TASKS", "EQUIPMENT", "CALENDAR"]);

function truthy(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

export interface PermissionTree {
  readonly roots: readonly PermissionNode[];
  /** Ids ticked on load (`has_permission`). */
  readonly granted: ReadonlySet<number>;
}

/**
 * Builds the tree from one user's `uihelper_user_permissions` rows. Roots are the rows without a
 * parent, children follow `parent`, both in row (`id`) order like the legacy Blade loops.
 */
export function buildPermissionTree(rows: readonly PermissionRow[]): PermissionTree {
  const sorted = [...rows].sort((a, b) => a.permission_id - b.permission_id);
  const byParent = new Map<number | null, PermissionRow[]>();
  for (const row of sorted) {
    const list = byParent.get(row.parent) ?? [];
    list.push(row);
    byParent.set(row.parent, list);
  }
  const build = (row: PermissionRow, dropped: boolean, seen: Set<number>): PermissionNode => {
    const name = row.permission_name ?? "";
    const isDropped = dropped || DROPPED_ROOTS.has(name);
    const next = new Set(seen).add(row.permission_id);
    return {
      id: row.permission_id,
      name,
      label: PERMISSION_LABELS[name] ?? name,
      dropped: isDropped,
      children: (byParent.get(row.permission_id) ?? [])
        .filter((child) => !next.has(child.permission_id))
        .map((child) => build(child, isDropped, next)),
    };
  };
  const roots = (byParent.get(null) ?? []).map((row) => build(row, false, new Set()));
  const granted = new Set(
    sorted.filter((r) => truthy(r.has_permission)).map((r) => r.permission_id),
  );
  return { roots, granted };
}

function descendants(node: PermissionNode): number[] {
  return node.children.flatMap((child) => [child.id, ...descendants(child)]);
}

function findNode(nodes: readonly PermissionNode[], id: number): PermissionNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children, id);
    if (found) return found;
  }
  return null;
}

/**
 * Port of the checkbox click + `check_hierachy`: the permission takes `checked`, and every
 * permission below it is set to the same value (ticked or unticked).
 */
export function togglePermission(
  roots: readonly PermissionNode[],
  checked: ReadonlySet<number>,
  id: number,
  value: boolean,
): Set<number> {
  const next = new Set(checked);
  const node = findNode(roots, id);
  for (const target of [id, ...(node ? descendants(node) : [])]) {
    if (value) next.add(target);
    else next.delete(target);
  }
  return next;
}

/** Ids of the permissions whose checkbox is disabled: those below a ticked permission. */
export function disabledPermissions(
  roots: readonly PermissionNode[],
  checked: ReadonlySet<number>,
): Set<number> {
  const disabled = new Set<number>();
  const walk = (nodes: readonly PermissionNode[], parentTicked: boolean) => {
    for (const node of nodes) {
      if (parentTicked) disabled.add(node.id);
      walk(node.children, parentTicked || checked.has(node.id));
    }
  };
  walk(roots, false);
  return disabled;
}

/** The ids Save sends: ticked and not disabled (legacy `#permission-save`), in tree order. */
export function permissionsToSave(
  roots: readonly PermissionNode[],
  checked: ReadonlySet<number>,
): number[] {
  const disabled = disabledPermissions(roots, checked);
  const out: number[] = [];
  const walk = (nodes: readonly PermissionNode[]) => {
    for (const node of nodes) {
      if (checked.has(node.id) && !disabled.has(node.id)) out.push(node.id);
      walk(node.children);
    }
  };
  walk(roots);
  return out;
}
