// Owner WP: P3-09
import "server-only";

/**
 * Request parsing shared by the chores API routes (`/api/chores/**`): the body fields of
 * `ChoresApiController::TrackChoreExecution` and `CalculateNextExecutionAssignments`.
 */
import { HttpError, type RequestContext, type TableRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { isIsoDate, phpFilterTrue, phpIsNumeric } from "@/server/services/stock/api";

import type { TrackChoreInput } from "./service";

/** Port of `IsIsoDateTime` (helpers/extensions.php): a real date and time as `Y-m-d H:i:s`. */
export function isIsoDateTime(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(value);
  if (!match || !isIsoDate(match[1])) return false;
  return Number(match[2]) < 24 && Number(match[3]) < 60 && Number(match[4]) < 60;
}

/** PHP `empty()` for a request body value. */
function phpEmpty(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === false ||
    value === "" ||
    value === 0 ||
    value === "0" ||
    (Array.isArray(value) && value.length === 0)
  );
}

/** PHP `filter_var($value, FILTER_VALIDATE_BOOLEAN)` is `true` for a body value. */
function phpBoolTrue(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  return typeof value === "string" && phpFilterTrue(value);
}

/** An integer id from a body value or `null` (PHP passes `'2'` and `2` alike). */
function integerId(value: unknown): number | null {
  if (!phpIsNumeric(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : null;
}

/**
 * The body of `POST /chores/{choreId}/execute` (`TrackChoreExecution`): `tracked_time` (an ISO
 * date or date-time, else now), `skipped` (PHP boolean filter), `done_by` (non-empty, else the
 * current user). A `done_by` that is no integer id cannot name a user: "User does not exist".
 */
export function trackChoreInput(
  ctx: RequestContext,
  body: Record<string, unknown>,
): TrackChoreInput {
  const tracked = body.tracked_time;
  const trackedTime =
    isIsoDateTime(tracked) || isIsoDate(tracked) ? tracked : ctx.clock.nowLocalString();
  const input: TrackChoreInput = { trackedTime, skipped: phpBoolTrue(body.skipped) };
  if (!phpEmpty(body.done_by)) {
    const doneBy = integerId(body.done_by);
    if (doneBy === null) throw new HttpError(400, "User does not exist");
    input.doneBy = doneBy;
  }
  return input;
}

/**
 * The `chore_id` of `POST /chores/executions/calculate-next-assignments`: set only when non-empty
 * and numeric (legacy), else `null` = all chores. A non-integer number names no chore.
 */
export function calculateAssignmentsChoreId(body: Record<string, unknown>): number | null {
  const value = body.chore_id;
  if (phpEmpty(value) || !phpIsNumeric(value)) return null;
  const id = integerId(value);
  if (id === null) throw new HttpError(400, "Chore does not exist");
  return id;
}

/** PHP `filter_var($value, FILTER_VALIDATE_INT)`: optional sign, no leading zeros, trimmed. */
export function phpValidateInt(value: string | undefined): number | null {
  if (value === undefined) return null;
  const match = /^\s*([+-]?)(0|[1-9]\d*)\s*$/.exec(value);
  if (!match) return null;
  const n = Number(`${match[1]}${match[2]}`);
  return Number.isSafeInteger(n) ? n : null;
}

/** The `chores_log` row legacy returns after tracking (`$this->DB->chores_log($id)`). */
export async function getChoreExecution(
  ctx: RequestContext,
  executionId: number,
): Promise<TableRow<"chores_log"> | null> {
  return createRepository(ctx).findById("chores_log", executionId);
}

/** The ids of all chores (legacy `$this->DB->chores()`, primary key order). */
export async function allChoreIds(ctx: RequestContext): Promise<number[]> {
  const rows = await createRepository(ctx).find("chores", {});
  return rows.map((r) => r.id).sort((a, b) => a - b);
}
