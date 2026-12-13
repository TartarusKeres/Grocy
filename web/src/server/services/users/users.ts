// Owner WP: P2-01
import "server-only";

import {
  NotFoundError,
  type RequestContext,
  type TableRow,
  type ViewRow,
} from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { users_dto } from "@/server/readmodels/users_dto";

import { hashPassword } from "../../auth/passwords";
import { createUser as createUserWithDefaultPermissions } from "../../auth/users";

export { getUserDisplayName } from "../../auth/users";

export type UserDto = ViewRow<"users_dto">;

export interface UserInput {
  readonly username: string;
  readonly first_name: string | null;
  readonly last_name: string | null;
  /** Edit: null or `''` keeps the current password. */
  readonly password: string | null;
  readonly picture_file_name: string | null;
}

/**
 * Port of `UsersService::CreateUser`: the user (argon2id password hash), then one
 * `user_permissions` row per `DEFAULT_PERMISSIONS` name. Throws the repository's
 * `UNIQUE constraint failed: users.username` for a taken username.
 */
export function createUser(
  ctx: RequestContext,
  input: UserInput & { readonly password: string },
): Promise<TableRow<"users">> {
  return createUserWithDefaultPermissions(
    ctx,
    input.username,
    input.first_name,
    input.last_name,
    input.password,
    input.picture_file_name,
  );
}

/**
 * Port of `UsersService::EditUser`. Every field is overwritten (a missing picture clears it); the
 * password only when one is given.
 */
export async function editUser(ctx: RequestContext, userId: number, input: UserInput) {
  const repo = createRepository(ctx);
  if ((await repo.count("users", { id: userId })) === 0) {
    // Legacy: UsersService.php, line 44
    throw new NotFoundError("User does not exist");
  }
  const changes: Record<string, string | null> = {
    username: input.username,
    first_name: input.first_name,
    last_name: input.last_name,
    picture_file_name: input.picture_file_name,
  };
  if (input.password !== null && input.password !== "") {
    changes.password = await hashPassword(input.password);
  }
  await repo.update("users", { id: userId }, changes);
}

/**
 * Port of `UsersService::DeleteUser`: deletes the `users` row only. Legacy has no trigger or
 * cascade on `users`: permissions, settings and sessions of the user stay (deliberately kept).
 */
export async function deleteUser(ctx: RequestContext, userId: number): Promise<void> {
  const deleted = await createRepository(ctx).delete("users", { id: userId });
  if (deleted === 0) {
    // Legacy failed with a PHP error (500) on `null->delete()`; decision p2-01-users-api.
    throw new NotFoundError("User does not exist");
  }
}

/** Port of `UsersService::GetUsersAsDto` (the `users_dto` view). */
export function getUsersAsDto(
  ctx: RequestContext,
  options?: Parameters<typeof users_dto.query>[1],
): Promise<UserDto[]> {
  return users_dto.query(ctx, options);
}
