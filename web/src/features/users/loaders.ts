// Owner WP: P5-02
import "server-only";

import { cookies } from "next/headers";
import { forbidden, notFound } from "next/navigation";

import { formatTimeago } from "@/lib/format";
import { requirePagePermission } from "@/server/auth";
import { getPageRequestContext } from "@/server/auth";
import {
  SESSION_TOKEN_COOKIE_NAME_ACCESS,
  SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME,
  hashToken,
} from "@/server/auth/sessions";
import { PERMISSION, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { uihelper_user_permissions } from "@/server/readmodels/uihelper_user_permissions";
import { getUserDisplayName, getUsersAsDto } from "@/server/services/users";

import type { PermissionRow } from "./permission-tree";
import type { SessionListRow, UserFormUser, UserListRow } from "./types";

/** `/user/{userId}` ids: a positive integer, else 404 (legacy rendered a PHP error). */
function parseUserId(value: string): number {
  if (!/^\d+$/.test(value)) notFound();
  return Number(value);
}

async function loadUser(ctx: RequestContext, userId: number): Promise<UserFormUser> {
  const user = await createRepository(ctx).findById("users", userId);
  if (!user) notFound();
  return {
    id: user.id,
    username: user.username,
    first_name: user.first_name,
    last_name: user.last_name,
    picture_file_name: user.picture_file_name,
    display_name: getUserDisplayName(user),
  };
}

/** Port of the `User::CheckPermission` of `UserEditForm`/`SessionList`: own user or USERS_EDIT. */
async function requireEditPermission(userId: number): Promise<RequestContext> {
  const ctx = await getPageRequestContext();
  const permission = ctx.user?.id === userId ? PERMISSION.USERS_EDIT_SELF : PERMISSION.USERS_EDIT;
  if (!ctx.permissions.has(permission)) forbidden();
  return ctx;
}

/** Port of `UsersController::UsersList`: users ordered by username. */
export async function loadUsersList(): Promise<{
  users: UserListRow[];
  currentUserId: number | null;
}> {
  const ctx = await requirePagePermission(PERMISSION.USERS_READ);
  const users = await getUsersAsDto(ctx, { order: [["username", "asc"]] });
  return {
    users: users.map((u) => ({
      id: u.id ?? 0,
      username: u.username ?? "",
      first_name: u.first_name,
      last_name: u.last_name,
    })),
    currentUserId: ctx.user?.id ?? null,
  };
}

/** Port of `UsersController::UserEditForm` (`new` = create mode). */
export async function loadUserForm(
  userIdParam: string,
): Promise<{ mode: "create" } | { mode: "edit"; user: UserFormUser }> {
  if (userIdParam === "new") {
    await requirePagePermission(PERMISSION.USERS_CREATE);
    return { mode: "create" };
  }
  const userId = parseUserId(userIdParam);
  const ctx = await requireEditPermission(userId);
  return { mode: "edit", user: await loadUser(ctx, userId) };
}

/** Port of `UsersController::PermissionList`. */
export async function loadUserPermissions(userIdParam: string): Promise<{
  user: UserFormUser;
  rows: PermissionRow[];
  isSelf: boolean;
}> {
  const ctx = await requirePagePermission(PERMISSION.USERS_READ);
  const userId = parseUserId(userIdParam);
  const user = await loadUser(ctx, userId);
  const rows = await uihelper_user_permissions.query(ctx, { where: { user_id: userId } });
  return {
    user,
    rows: rows.flatMap((r) =>
      r.permission_id === null
        ? []
        : [
            {
              permission_id: r.permission_id,
              permission_name: r.permission_name,
              parent: r.parent,
              has_permission: r.has_permission,
            },
          ],
    ),
    isSelf: ctx.user?.id === userId,
  };
}

/** Port of `UsersController::SessionList`: the user's sessions, current ones marked. */
export async function loadUserSessions(userIdParam: string): Promise<{
  user: UserFormUser;
  sessions: SessionListRow[];
}> {
  const userId = parseUserId(userIdParam);
  const ctx = await requireEditPermission(userId);
  const user = await loadUser(ctx, userId);
  const jar = await cookies();
  const thisSession = new Set(
    [SESSION_TOKEN_COOKIE_NAME_ACCESS, SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME]
      .map((name) => jar.get(name)?.value)
      .filter((v): v is string => !!v)
      .map(hashToken),
  );
  const now = ctx.clock.now();
  const rows = await createRepository(ctx).find("sessions", { user_id: userId });
  const sessions = [...rows]
    .sort((a, b) => a.id - b.id)
    .map((row) => ({
      id: row.id,
      token_type: row.token_type === 1 ? "access" : row.token_type === 2 ? "remember_me" : "",
      token_hash: row.token_hash.substring(0, 8),
      this_session: thisSession.has(row.token_hash),
      created: formatTimeago(row.row_created_timestamp, now),
      expires: formatTimeago(row.expires, now),
      last_used: row.last_used
        ? formatTimeago(row.last_used, now)
        : { date: "never", relative: "" },
      last_used_sort: row.last_used ?? "",
      client_info: row.client_info ?? "",
    }));
  return { user, sessions };
}
