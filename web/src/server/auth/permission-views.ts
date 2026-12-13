// Owner WP: P1-09
import "server-only";

import type {
  ReadModelQueryOptions,
  RequestContext,
  RowFilter,
  SqlValue,
  ViewName,
} from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { applyInMemory, fromLegacyAst, schemaInfoForView, type ObjectsQuery } from "@/server/query";

/**
 * The permission views (`permission_tree`, `user_permissions_resolved`,
 * `uihelper_user_permissions`, migrations/0110.sql) computed in TypeScript, in the row order
 * SQLite produces for them (checked against the fixture snapshots).
 */

/** The columns of `permission_hierarchy` the views read. */
export interface HierarchyRow {
  readonly id: number;
  readonly name: string | null;
  readonly parent: number | null;
}

/** The columns of `user_permissions` the views read. */
export interface UserPermissionRow {
  readonly user_id: number | null;
  readonly permission_id: number | null;
}

export interface PermissionTreeRow {
  id: number;
  name: string | null;
}

/** Compare like SQLite `BINARY` collation on text (byte order of UTF-8 ≈ code point order). */
function compareText(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a < b ? -1 : 1;
}

/**
 * Port of the recursive CTE of `permission_tree`:
 * every permission paired with itself and each permission below it.
 *
 * SQLite runs a recursive CTE with a FIFO queue: the seed rows in table order (`id`), then, for each
 * row taken from the queue, its children. The children come in `name` order because SQLite scans
 * `permission_hierarchy` through the unique `name` index. `UNION` drops duplicates (and stops
 * cycles) before they are queued.
 */
export function computePermissionTree(hierarchy: readonly HierarchyRow[]): PermissionTreeRow[] {
  const byId = [...hierarchy].sort((a, b) => a.id - b.id);
  const byName = [...hierarchy].sort((a, b) => compareText(a.name, b.name) || a.id - b.id);
  const children = new Map<number, HierarchyRow[]>();
  for (const row of byName) {
    if (row.parent === null) continue;
    const list = children.get(row.parent) ?? [];
    list.push(row);
    children.set(row.parent, list);
  }

  interface PermRow {
    readonly root: number;
    readonly child: number;
    readonly name: string | null;
    readonly parent: number | null;
  }
  const seen = new Set<string>();
  const queue: PermRow[] = [];
  const push = (row: PermRow) => {
    const key = `${row.root}\u0000${row.child}\u0000${row.name ?? "\u0001"}\u0000${row.parent ?? "\u0001"}`;
    if (seen.has(key)) return;
    seen.add(key);
    queue.push(row);
  };
  for (const ph of byId) push({ root: ph.id, child: ph.id, name: ph.name, parent: ph.parent });
  const out: PermissionTreeRow[] = [];
  for (let i = 0; i < queue.length; i++) {
    const perm = queue[i]!;
    out.push({ id: perm.root, name: perm.name });
    for (const ph of children.get(perm.child) ?? []) {
      push({ root: perm.root, child: ph.id, name: ph.name, parent: ph.id });
    }
  }
  return out;
}

export interface UserPermissionsResolvedRow {
  id: number;
  user_id: number;
  permission_name: string | null;
}

/** Permission ids granted directly, by user id. */
function grantsByUser(userPermissions: readonly UserPermissionRow[]): Map<number, Set<number>> {
  const grants = new Map<number, Set<number>>();
  for (const up of userPermissions) {
    if (up.user_id === null || up.permission_id === null) continue;
    const set = grants.get(up.user_id) ?? new Set<number>();
    set.add(up.permission_id);
    grants.set(up.user_id, set);
  }
  return grants;
}

/**
 * Port of `user_permissions_resolved`: SQLite loops over `permission_tree` (outer) and `users`
 * (inner, `id` order). A permission reachable through two granted permissions appears twice, as in
 * legacy (the view has no `DISTINCT`).
 */
export function computeUserPermissionsResolved(
  tree: readonly PermissionTreeRow[],
  userIds: readonly number[],
  userPermissions: readonly UserPermissionRow[],
): UserPermissionsResolvedRow[] {
  const grants = grantsByUser(userPermissions);
  const users = [...userIds].sort((a, b) => a - b);
  const out: UserPermissionsResolvedRow[] = [];
  for (const pt of tree) {
    for (const userId of users) {
      if (grants.get(userId)?.has(pt.id)) {
        out.push({ id: userId, user_id: userId, permission_name: pt.name });
      }
    }
  }
  return out;
}

export interface UihelperUserPermissionsRow {
  id: number;
  user_id: number;
  permission_name: string | null;
  permission_id: number;
  has_permission: SqlValue;
  parent: number | null;
}

/** Port of `uihelper_user_permissions`: `permission_hierarchy` (outer, `id` order) × `users`. */
export function computeUihelperUserPermissions(
  hierarchy: readonly HierarchyRow[],
  resolved: readonly UserPermissionsResolvedRow[],
  userIds: readonly number[],
): UihelperUserPermissionsRow[] {
  const names = new Map<number, Set<string>>();
  for (const r of resolved) {
    if (r.permission_name === null) continue;
    const set = names.get(r.user_id) ?? new Set<string>();
    set.add(r.permission_name);
    names.set(r.user_id, set);
  }
  const users = [...userIds].sort((a, b) => a - b);
  const out: UihelperUserPermissionsRow[] = [];
  for (const ph of [...hierarchy].sort((a, b) => a.id - b.id)) {
    for (const userId of users) {
      out.push({
        id: ph.id,
        user_id: userId,
        permission_name: ph.name,
        permission_id: ph.id,
        // `NULL IN (…)` is NULL in SQL.
        has_permission: ph.name === null ? null : names.get(userId)?.has(ph.name) ? 1 : 0,
        parent: ph.parent,
      });
    }
  }
  return out;
}

/** The tables the permission views read. */
export interface PermissionTables {
  readonly hierarchy: HierarchyRow[];
  readonly userIds: number[];
  readonly userPermissions: UserPermissionRow[];
}

/** Loads `permission_hierarchy`, `users` and `user_permissions` (optionally of one user). */
export async function loadPermissionTables(
  ctx: RequestContext,
  userId?: number,
): Promise<PermissionTables> {
  const repo = createRepository(ctx);
  const hierarchy = await repo.find("permission_hierarchy");
  const users = await repo.find("users", userId === undefined ? {} : { id: userId });
  const userPermissions = await repo.find(
    "user_permissions",
    userId === undefined ? {} : { user_id: userId },
  );
  return {
    hierarchy: hierarchy.map((r) => ({ id: r.id, name: r.name, parent: toNumber(r.parent) })),
    userIds: users.map((u) => u.id),
    userPermissions: userPermissions.map((r) => ({
      user_id: toNumber(r.user_id),
      permission_id: toNumber(r.permission_id),
    })),
  };
}

/** Integer columns can hold text (SQLite affinity); text never equals an integer id in SQL. */
function toNumber(value: unknown): number | null {
  return typeof value === "number" ? value : null;
}

// --- Read-model options (computed views) --------------------------------------------------------

type Row = Record<string, unknown>;

function compare(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}

function matchesField(value: unknown, condition: unknown): boolean {
  const v = value ?? null;
  if (condition === null || typeof condition !== "object" || Array.isArray(condition)) {
    return v === (condition ?? null);
  }
  const ops = condition as Record<string, unknown>;
  for (const [op, operand] of Object.entries(ops)) {
    const ok = (() => {
      switch (op) {
        case "$eq":
          return v === (operand ?? null);
        case "$ne":
          return v !== (operand ?? null);
        case "$in":
          return (operand as unknown[]).some((o) => v === (o ?? null));
        case "$nin":
          return !(operand as unknown[]).some((o) => v === (o ?? null));
        case "$gt":
          return v !== null && operand != null && compare(v, operand) > 0;
        case "$gte":
          return v !== null && operand != null && compare(v, operand) >= 0;
        case "$lt":
          return v !== null && operand != null && compare(v, operand) < 0;
        case "$lte":
          return v !== null && operand != null && compare(v, operand) <= 0;
        default:
          throw new Error(`Unsupported RowFilter operator ${op}`);
      }
    })();
    if (!ok) return false;
  }
  return true;
}

/** In-memory {@link RowFilter} with MongoDB semantics (`{ x: null }` matches null). */
export function matchesRowFilter<R>(row: R, filter: RowFilter<R>): boolean {
  for (const [key, condition] of Object.entries(filter as Record<string, unknown>)) {
    if (key === "$and") {
      if (!(condition as RowFilter<R>[]).every((f) => matchesRowFilter(row, f))) return false;
    } else if (key === "$or") {
      if (!(condition as RowFilter<R>[]).some((f) => matchesRowFilter(row, f))) return false;
    } else if (!matchesField((row as Row)[key], condition)) {
      return false;
    }
  }
  return true;
}

/** Applies {@link ReadModelQueryOptions} to computed rows (legacy order unless `order` is given). */
export function applyReadModelOptions<R extends object>(
  view: ViewName,
  rows: R[],
  options: ReadModelQueryOptions<R> = {},
): R[] {
  let out = options.where ? rows.filter((r) => matchesRowFilter(r, options.where!)) : rows;
  const schema = schemaInfoForView(view);
  if (options.query) {
    out = applyInMemory(out, fromLegacyAst(options.query), schema);
  }
  const paging: ObjectsQuery = {
    ...(options.order
      ? { order: options.order.map(([field, direction]) => ({ field, direction })) }
      : {}),
    ...(options.limit !== undefined || options.offset !== undefined
      ? { limit: options.limit ?? -1, offset: options.offset ?? 0 }
      : {}),
  };
  if (paging.order || paging.limit !== undefined) out = applyInMemory(out, paging, schema);
  return out;
}
