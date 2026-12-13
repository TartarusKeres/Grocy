// Owner WP: P1-09
import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { formatLocalDateTime } from "@/server/clock";
import type { RequestContext, TableRow } from "@/server/contracts";
import { getDbChangedTime, setDbChangedTime } from "@/server/db/changed-time";
import { createRepository } from "@/server/db/repository";

import {
  SESSION_TOKEN_EXPIRATION_SECONDS_ACCESS,
  SESSION_TOKEN_EXPIRATION_SECONDS_REMEMBER_ME,
  SESSION_TOKEN_TYPE_ACCESS,
  type SessionTokenType,
} from "./constants";

/** Port of `SessionService` (services/SessionService.php). */

export {
  SESSION_TOKEN_COOKIE_NAME_ACCESS,
  SESSION_TOKEN_COOKIE_NAME_REMEMBER_ME,
  SESSION_TOKEN_EXPIRATION_SECONDS_ACCESS,
  SESSION_TOKEN_EXPIRATION_SECONDS_REMEMBER_ME,
  SESSION_TOKEN_TYPE_ACCESS,
  SESSION_TOKEN_TYPE_REMEMBER_ME,
  type SessionTokenType,
} from "./constants";

/** The context the session functions use (database, clock, config). */
export type SessionContext = RequestContext;

/** `hash('sha256', $token)` (lower-case hex). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function localTime(ctx: SessionContext, offsetSeconds = 0): string {
  return formatLocalDateTime(new Date(ctx.clock.now().getTime() + offsetSeconds * 1000));
}

function expirationSeconds(tokenType: SessionTokenType): number {
  return tokenType === SESSION_TOKEN_TYPE_ACCESS
    ? SESSION_TOKEN_EXPIRATION_SECONDS_ACCESS
    : SESSION_TOKEN_EXPIRATION_SECONDS_REMEMBER_ME;
}

/** Port of `SessionService::CreateToken`: stores the SHA-256 of a new random token, returns the token. */
export async function createToken(
  ctx: SessionContext,
  tokenType: SessionTokenType,
  userId: number,
  clientInfo: string,
): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const repo = createRepository(ctx);
  await repo.insert("sessions", {
    user_id: userId,
    token_type: tokenType,
    token_hash: hashToken(token),
    expires: localTime(ctx, expirationSeconds(tokenType)),
    client_info: clientInfo,
    last_used: localTime(ctx),
  });
  await deleteExpiredTokens(ctx);
  return token;
}

/** Port of `SessionService::DeleteToken`. */
export async function deleteToken(
  ctx: SessionContext,
  tokenType: SessionTokenType,
  token: string,
): Promise<void> {
  await createRepository(ctx).delete("sessions", {
    token_type: tokenType,
    token_hash: hashToken(token),
  });
  await deleteExpiredTokens(ctx);
}

/**
 * Port of `SessionService::ValidateToken`: true when the token exists and has not expired; updates
 * `last_used` without changing the DB-changed time (like legacy, which restores the file mtime).
 */
export async function validateToken(
  ctx: SessionContext,
  tokenType: SessionTokenType,
  token: string | undefined,
): Promise<boolean> {
  if (!token) return false;
  const repo = createRepository(ctx);
  const filter = {
    token_type: tokenType,
    token_hash: hashToken(token),
    expires: { $gt: localTime(ctx) },
  };
  const row = await repo.findOne("sessions", filter);
  if (!row) return false;
  const changedTime = await getDbChangedTime(ctx.database, ctx.clock);
  await repo.update("sessions", { id: row.id }, { last_used: localTime(ctx) });
  await setDbChangedTime(ctx.database, changedTime);
  return true;
}

/** Port of `SessionService::GetUserByToken` (does not check expiry, like legacy). */
export async function getUserByToken(
  ctx: SessionContext,
  tokenType: SessionTokenType,
  token: string,
): Promise<TableRow<"users"> | null> {
  const repo = createRepository(ctx);
  const session = await repo.findOne("sessions", {
    token_type: tokenType,
    token_hash: hashToken(token),
  });
  if (!session || typeof session.user_id !== "number") return null;
  return repo.findById("users", session.user_id);
}

/** Port of `SessionService::GetDefaultUser`: the user with the lowest id. */
export function getDefaultUser(ctx: SessionContext): Promise<TableRow<"users"> | null> {
  return createRepository(ctx).findOne("users", {});
}

/** Port of `SessionService::DeleteExpiredTokens`. */
export async function deleteExpiredTokens(ctx: SessionContext): Promise<void> {
  await createRepository(ctx).delete("sessions", { expires: { $lt: localTime(ctx) } });
}
