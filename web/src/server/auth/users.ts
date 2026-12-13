// Owner WP: P1-09
import "server-only";

import type { RequestContext, RequestUser, TableRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";

import { hashPassword } from "./passwords";

/** Port of `GetUserDisplayName()` (helpers/extensions.php). PHP `empty()`: null and `''`. */
export function getUserDisplayName(
  user: Pick<TableRow<"users">, "username" | "first_name" | "last_name">,
): string {
  const first = user.first_name ?? "";
  const last = user.last_name ?? "";
  if (first === "" && last !== "") return last;
  if (last === "" && first !== "") return first;
  if (last !== "" && first !== "") return `${first} ${last}`;
  return user.username ?? "";
}

/** A `users` row as the request user. */
export function toRequestUser(row: TableRow<"users">): RequestUser {
  return {
    id: row.id,
    username: row.username ?? "",
    first_name: row.first_name ?? null,
    last_name: row.last_name ?? null,
    display_name: getUserDisplayName(row),
    picture_file_name: row.picture_file_name ?? null,
  };
}

/** The user with this username, or null. */
export function findUserByUsername(
  ctx: RequestContext,
  username: string,
): Promise<TableRow<"users"> | null> {
  return createRepository(ctx).findOne("users", { username });
}

/**
 * Port of `UsersService::CreateUser` as the reverse-proxy provider needs it (auto-created users):
 * the user, then one `user_permissions` row per `DEFAULT_PERMISSIONS` name. The user
 * administration service (P2-01) owns the public user API.
 */
export async function createUser(
  ctx: RequestContext,
  username: string,
  firstName: string | null,
  lastName: string | null,
  password: string,
  pictureFileName: string | null = null,
): Promise<TableRow<"users">> {
  const passwordHash = await hashPassword(password);
  return withTransaction(async () => {
    const repo = createRepository(ctx);
    const id = await repo.insert("users", {
      username,
      first_name: firstName,
      last_name: lastName,
      password: passwordHash,
      picture_file_name: pictureFileName,
    });
    const names = defaultPermissionNames(ctx);
    const permissions = await repo.find("permission_hierarchy", { name: { $in: names } });
    for (const perm of permissions) {
      await repo.insert("user_permissions", { user_id: id, permission_id: perm.id });
    }
    const row = await repo.findById("users", id);
    if (!row) throw new Error(`User ${id} vanished after insert`);
    return row;
  });
}

/** `GROCY_DEFAULT_PERMISSIONS` (an array, or a JSON/comma list from env, P1-03 parses it). */
function defaultPermissionNames(ctx: RequestContext): string[] {
  const value: unknown = ctx.config.settings.DEFAULT_PERMISSIONS;
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string" && value !== "") return value.split(",").map((s) => s.trim());
  return [];
}
