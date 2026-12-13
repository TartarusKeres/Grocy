// Owner WP: P1-09
import "server-only";

import {
  PermissionMissingError,
  isPermissionName,
  tryGetRequestContext,
  type PermissionName,
  type RequestContext,
  type RequestUser,
} from "@/server/contracts";

import {
  computePermissionTree,
  computeUserPermissionsResolved,
  loadPermissionTables,
} from "./permission-views";

/**
 * Port of `User::GetPermissions()` (controllers/Users/User.php): the names of
 * `user_permissions_resolved` for one user, implied permissions included.
 */
export async function resolveUserPermissions(
  ctx: RequestContext,
  userId: number,
): Promise<Set<PermissionName>> {
  const tables = await loadPermissionTables(ctx, userId);
  const rows = computeUserPermissionsResolved(
    computePermissionTree(tables.hierarchy),
    [userId],
    tables.userPermissions,
  );
  const names = new Set<PermissionName>();
  for (const row of rows) {
    if (row.permission_name !== null && isPermissionName(row.permission_name)) {
      names.add(row.permission_name);
    }
  }
  return names;
}

/** Port of `User::HasPermission` for the given (or current) request context. */
export function hasPermission(
  permission: PermissionName,
  ctx: RequestContext | undefined = tryGetRequestContext(),
): boolean {
  return ctx?.permissions.has(permission) ?? false;
}

/** Port of `User::HasPermissions(...)`: every permission is held. */
export function hasPermissions(
  permissions: readonly PermissionName[],
  ctx: RequestContext | undefined = tryGetRequestContext(),
): boolean {
  return permissions.every((p) => hasPermission(p, ctx));
}

/**
 * Port of `User::CheckPermission`: throws `PermissionMissingError` (403 in the API wrapper) when
 * the current request lacks `permission`. Page loaders use `requirePagePermission` (renders the
 * 403 page) instead.
 */
export function requirePermission(
  permission: PermissionName,
  ctx: RequestContext | undefined = tryGetRequestContext(),
): void {
  if (!hasPermission(permission, ctx)) throw new PermissionMissingError(permission);
}

/** The current user of the active request context (`GROCY_USER_*`), or null. */
export function getCurrentUser(
  ctx: RequestContext | undefined = tryGetRequestContext(),
): RequestUser | null {
  return ctx?.user ?? null;
}
