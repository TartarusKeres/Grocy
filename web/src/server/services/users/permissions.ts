// Owner WP: P2-01
import "server-only";

import type { RequestContext, TableRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";

/** Port of `UsersApiController::ListPermissions`: the user's `user_permissions` rows. */
export function listUserPermissions(
  ctx: RequestContext,
  userId: number,
): Promise<TableRow<"user_permissions">[]> {
  return createRepository(ctx).find("user_permissions", { user_id: userId });
}

/**
 * Port of `UsersApiController::AddPermission`. A permission the user already has fails with the
 * repository's `UNIQUE constraint failed: user_permissions.user_id, ...` like legacy.
 */
export async function addUserPermission(
  ctx: RequestContext,
  userId: number,
  permissionId: number,
): Promise<void> {
  await createRepository(ctx).insert("user_permissions", {
    user_id: userId,
    permission_id: permissionId,
  });
}

/**
 * Port of `UsersApiController::SetPermissions`: replaces the user's permissions, in one
 * transaction. ADR-011: the demo/prerelease "always ADMIN" rule is dropped.
 */
export function setUserPermissions(
  ctx: RequestContext,
  userId: number,
  permissionIds: readonly number[],
): Promise<void> {
  return withTransaction(async () => {
    const repo = createRepository(ctx);
    await repo.delete("user_permissions", { user_id: userId });
    for (const permissionId of permissionIds) {
      await repo.insert("user_permissions", { user_id: userId, permission_id: permissionId });
    }
  });
}
