// Owner WP: P2-13
import "server-only";

import {
  GrocyError,
  NotFoundError,
  ValidationError,
  type RequestContext,
  type TableRow,
  type ViewRow,
} from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import { chores_current } from "@/server/readmodels/chores_current";
import { chores_execution_average_frequency } from "@/server/readmodels/chores_execution_average_frequency";
import { chores_execution_users_statistics } from "@/server/readmodels/chores_execution_users_statistics";
import { bookingIds, type BookingOptions } from "@/server/services/stock/bookings/common";
import { consumeProduct } from "@/server/services/stock/bookings/consume";
import { getUsersAsDto, type UserDto } from "@/server/services/users";

/** Port of the ChoresService constants (services/ChoresService.php:7-17). */
export const CHORE_ASSIGNMENT_TYPE = {
  IN_ALPHABETICAL_ORDER: "in-alphabetical-order",
  NO_ASSIGNMENT: "no-assignment",
  RANDOM: "random",
  WHO_LEAST_DID_FIRST: "who-least-did-first",
} as const;

export const CHORE_PERIOD_TYPE = {
  HOURLY: "hourly",
  DAILY: "daily",
  MANUALLY: "manually",
  MONTHLY: "monthly",
  WEEKLY: "weekly",
  YEARLY: "yearly",
  ADAPTIVE: "adaptive",
} as const;

/** Options of the chore services. `random` replaces PHP `array_rand` (returns [0, 1)). */
export interface ChoreOptions extends BookingOptions {
  random?: () => number;
}

type Chore = TableRow<"chores">;

/** PHP `empty()` for a database value. */
function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === "" || value === 0 || value === "0";
}

/** PHP loose `==` between a user id and an `assignment_config` part / stored id. */
function looseIdEquals(id: number, value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "number") return value === id;
  const text = String(value).trim();
  return (
    text !== "" && /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(text) && Number(text) === id
  );
}

function findUser(users: readonly UserDto[], id: unknown): UserDto | null {
  return users.find((u) => u.id !== null && looseIdEquals(u.id, id)) ?? null;
}

async function requireChore(
  ctx: RequestContext,
  choreId: number,
  message = "Chore does not exist",
) {
  const chore = await createRepository(ctx).findById("chores", choreId);
  if (!chore) throw new NotFoundError(message);
  return chore;
}

/** `MAX(tracked_time)` of the chore's log rows that match `filter` (text order, NULLs ignored). */
async function lastTrackedTime(
  ctx: RequestContext,
  choreId: number,
  includeSkipped: boolean,
): Promise<string | null> {
  const rows = await createRepository(ctx).find("chores_log", {
    chore_id: choreId,
    undone: 0,
    ...(includeSkipped ? {} : { skipped: 0 }),
  });
  let last: string | null = null;
  for (const r of rows) {
    const t = r.tracked_time as string | null;
    if (t !== null && (last === null || t > last)) last = t;
  }
  return last;
}

/** Port of ChoresService::CalculateNextExecutionAssignment (services/ChoresService.php:19-102). */
export async function calculateNextExecutionAssignment(
  ctx: RequestContext,
  choreId: number,
  options: ChoreOptions = {},
): Promise<void> {
  const repository = createRepository(ctx);
  const chore = await requireChore(ctx, choreId);
  let nextUserId: number | null = null;

  if (!isEmpty(chore.rescheduled_next_execution_assigned_to_user_id)) {
    nextUserId = Number(chore.rescheduled_next_execution_assigned_to_user_id);
  } else {
    const last = await lastTrackedTime(ctx, choreId, true);
    const lastRow =
      last === null
        ? null
        : await repository.findOne(
            "chores_log",
            { chore_id: choreId, tracked_time: last, undone: 0 },
            { sort: [["row_created_timestamp", "desc"]] },
          );
    const lastDoneBy = lastRow?.done_by_user_id ?? null;

    const users = await getUsersAsDto(ctx);
    const config = chore.assignment_config;
    const parts = isEmpty(config) ? [] : String(config).split(",");
    const assigned = users.filter(
      (u) => u.id !== null && parts.some((p) => looseIdEquals(u.id!, p)),
    );

    switch (chore.assignment_type) {
      case CHORE_ASSIGNMENT_TYPE.RANDOM: {
        // Legacy array_rand() throws on an empty list; no user is assigned instead
        // (decision p2-13-chores-service).
        if (assigned.length > 0) {
          const random = options.random ?? Math.random;
          const index = assigned.length === 1 ? 0 : Math.floor(random() * assigned.length);
          nextUserId = assigned[Math.min(index, assigned.length - 1)]!.id;
        }
        break;
      }
      case CHORE_ASSIGNMENT_TYPE.IN_ALPHABETICAL_ORDER: {
        // usort with strcmp (byte order, stable).
        const sorted = [...assigned].sort((a, b) => {
          const x = a.display_name ?? "";
          const y = b.display_name ?? "";
          return x < y ? -1 : x > y ? 1 : 0;
        });
        let nextRoundMatches = false;
        for (const user of sorted) {
          if (nextRoundMatches) {
            nextUserId = user.id;
            break;
          }
          if (user.id !== null && looseIdEquals(user.id, lastDoneBy)) nextRoundMatches = true;
        }
        if (nextUserId === null) nextUserId = sorted[0]?.id ?? null;
        break;
      }
      case CHORE_ASSIGNMENT_TYPE.WHO_LEAST_DID_FIRST: {
        const stats = await chores_execution_users_statistics.query(ctx, {
          where: { chore_id: choreId },
        });
        // ORDER BY execution_count LIMIT 1; ties keep the view order (user id).
        const row = [...stats].sort(
          (a, b) => Number(a.execution_count) - Number(b.execution_count),
        )[0];
        if (row) nextUserId = row.user_id;
        break;
      }
    }
  }

  await repository.update(
    "chores",
    { id: choreId },
    { next_execution_assigned_to_user_id: nextUserId },
  );
}

/** The result of {@link getChoreDetails} (legacy keys). */
export interface ChoreDetails {
  chore: Chore;
  last_tracked: string | null;
  tracked_count: number;
  last_done_by: UserDto | null;
  next_estimated_execution_time: string | null;
  next_execution_assigned_user: UserDto | null;
  average_execution_frequency_hours: number | null;
}

/** Port of ChoresService::GetChoreDetails (services/ChoresService.php:104-141). */
export async function getChoreDetails(ctx: RequestContext, choreId: number): Promise<ChoreDetails> {
  const repository = createRepository(ctx);
  const chore = await requireChore(ctx, choreId);
  const users = await getUsersAsDto(ctx);

  const trackedCount = await repository.count("chores_log", {
    chore_id: choreId,
    undone: 0,
    skipped: 0,
  });
  const lastTracked = await lastTrackedTime(ctx, choreId, false);
  const current = await chores_current.query(ctx, { where: { chore_id: choreId } });
  const average = await chores_execution_average_frequency.query(ctx, {
    where: { chore_id: choreId },
  });

  // Legacy quirk kept: the last row is looked up without the `skipped = 0` filter.
  const lastRow =
    lastTracked === null
      ? null
      : await repository.findOne("chores_log", {
          chore_id: choreId,
          tracked_time: lastTracked,
          undone: 0,
        });

  return {
    chore,
    last_tracked: lastTracked,
    tracked_count: trackedCount,
    last_done_by: lastRow ? findUser(users, lastRow.done_by_user_id) : null,
    next_estimated_execution_time: minText(current.map((c) => c.next_estimated_execution_time)),
    next_execution_assigned_user: isEmpty(chore.next_execution_assigned_to_user_id)
      ? null
      : findUser(users, chore.next_execution_assigned_to_user_id),
    average_execution_frequency_hours:
      (average[0]?.average_frequency_hours as number | null | undefined) ?? null,
  };
}

function minText(values: readonly unknown[]): string | null {
  let best: string | null = null;
  for (const v of values) {
    if (v === null || v === undefined) continue;
    const s = String(v);
    if (best === null || s < best) best = s;
  }
  return best;
}

/** A `chores_current` row with the assigned user (GetCurrent). */
export type CurrentChore = ViewRow<"chores_current"> & {
  next_execution_assigned_user: UserDto | null;
};

/** Port of ChoresService::GetCurrent (services/ChoresService.php:143-161). */
export async function getCurrent(ctx: RequestContext): Promise<CurrentChore[]> {
  const users = await getUsersAsDto(ctx);
  const rows = await chores_current.query(ctx);
  return rows.map((row) => ({
    ...row,
    next_execution_assigned_user: isEmpty(row.next_execution_assigned_to_user_id)
      ? null
      : findUser(users, row.next_execution_assigned_to_user_id),
  }));
}

/** Input of {@link trackChore} (legacy `$trackedTime`, `$doneBy`, `$skipped`). */
export interface TrackChoreInput {
  trackedTime: string;
  /** Default: the current user (`GROCY_USER_ID`). */
  doneBy?: number;
  skipped?: boolean;
}

/**
 * Port of ChoresService::TrackChore (services/ChoresService.php:163-229). Returns the new
 * `chores_log` id. Runs in one transaction (legacy did not).
 */
export async function trackChore(
  ctx: RequestContext,
  choreId: number,
  input: TrackChoreInput,
  options: ChoreOptions = {},
): Promise<number> {
  return withTransaction(async () => {
    const repository = createRepository(ctx);
    const chore = await requireChore(ctx, choreId);
    const doneBy = input.doneBy ?? ctx.user?.id ?? null;
    const skipped = input.skipped ?? false;

    if (doneBy === null || !(await repository.findById("users", doneBy))) {
      throw new NotFoundError("User does not exist");
    }

    let trackedTime = input.trackedTime;
    if (Number(chore.track_date_only) === 1) {
      trackedTime = `${trackedTime.slice(0, 10)} 00:00:00`;
    }

    if (skipped && chore.period_type === CHORE_PERIOD_TYPE.MANUALLY) {
      throw new ValidationError("Chores without a schedule can't be skipped");
    }

    if (
      Number(chore.consume_product_on_execution) === 1 &&
      !skipped &&
      !isEmpty(chore.product_id)
    ) {
      const productId = Number(chore.product_id);
      const stock = await repository.find("stock", { product_id: productId });
      const stockAmount =
        stock.length === 0 ? null : stock.reduce((s, r) => s + Number(r.amount ?? 0), 0);
      const needed = chore.product_amount === null ? null : Number(chore.product_amount);
      // PHP: null < x is true for any x > 0 / non-null; null < null is false.
      if (
        needed !== null &&
        (stockAmount === null ? needed > 0 || needed < 0 : stockAmount < needed)
      ) {
        throw new GrocyError(
          "Chore has a product to consume on execution of which not enough is in stock",
        );
      }
      await consumeProduct(
        ctx,
        productId,
        {
          amount: needed ?? 0,
          spoiled: false,
          transactionId: bookingIds(ctx, options)(),
          allowSubproductSubstitution: true,
        },
        options,
      );
    }

    const current = await chores_current.query(ctx, { where: { chore_id: choreId } });
    const scheduled = current[0]?.next_estimated_execution_time ?? null;

    const id = await repository.insert("chores_log", {
      chore_id: choreId,
      tracked_time: trackedTime,
      done_by_user_id: doneBy,
      skipped: skipped ? 1 : 0,
      scheduled_execution_time: scheduled as string | null,
    });

    if (!isEmpty(chore.rescheduled_date)) {
      await repository.update("chores", { id: choreId }, { rescheduled_date: null });
    }
    if (!isEmpty(chore.rescheduled_next_execution_assigned_to_user_id)) {
      await repository.update(
        "chores",
        { id: choreId },
        { rescheduled_next_execution_assigned_to_user_id: null },
      );
    }

    await calculateNextExecutionAssignment(ctx, choreId, options);
    return id;
  });
}

/** Port of ChoresService::UndoChoreExecution (services/ChoresService.php:231-246). */
export async function undoChoreExecution(
  ctx: RequestContext,
  executionId: number,
  options: ChoreOptions = {},
): Promise<void> {
  await withTransaction(async () => {
    const repository = createRepository(ctx);
    const row = await repository.findOne("chores_log", { id: executionId, undone: 0 });
    if (!row) throw new NotFoundError("Execution does not exist or was already undone");
    await repository.update(
      "chores_log",
      { id: executionId },
      { undone: 1, undone_timestamp: ctx.clock.nowLocalString() },
    );
    await calculateNextExecutionAssignment(ctx, Number(row.chore_id), options);
  });
}

/** Port of ChoresService::MergeChores (services/ChoresService.php:248-277). */
export async function mergeChores(
  ctx: RequestContext,
  choreIdToKeep: number,
  choreIdToRemove: number,
): Promise<void> {
  await requireChore(ctx, choreIdToKeep, "$choreIdToKeep does not exist or is inactive");
  await requireChore(ctx, choreIdToRemove, "$choreIdToRemove does not exist or is inactive");
  if (choreIdToKeep === choreIdToRemove) {
    throw new ValidationError("$choreIdToKeep cannot equal $choreIdToRemove");
  }
  await withTransaction(async () => {
    const repository = createRepository(ctx);
    await repository.update(
      "chores_log",
      { chore_id: choreIdToRemove },
      { chore_id: choreIdToKeep },
    );
    await repository.delete("chores", { id: choreIdToRemove });
  });
}
