// Owner WP: P5-16
import "server-only";

/**
 * Server-side reads of the chores pages: ports of the `ChoresController` actions (Overview,
 * TrackChoreExecution, Journal, ChoresList, ChoreEditForm). Dates are shown as stored, with the
 * contextual relative time of the legacy `timeago` elements.
 */
import { formatTimeago } from "@/lib/format";
import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getReadModel } from "@/server/readmodels";
import { getCurrent } from "@/server/services/chores";
import { sqliteDatetime } from "@/server/services/chores/sqlite-date";
import { phpFilterInt } from "@/server/services/stock/bookings-api";
import { getUsersAsDto } from "@/server/services/users";

import { choreDueType } from "../logic";
import type {
  ChoreFormData,
  ChoreFormRow,
  ChoresJournalData,
  ChoresListRow,
  ChoresOverviewData,
  ChoreTrackingData,
  DateCell,
  NamedOption,
  UserOption,
} from "../types";

type Row = Record<string, unknown>;
type SearchParams = Record<string, string | string[] | undefined>;

const num = (value: unknown): number => (value === null || value === undefined ? 0 : Number(value));
const numOrNull = (value: unknown): number | null =>
  value === null || value === undefined || value === "" ? null : Number(value);
const textOrNull = (value: unknown): string | null =>
  value === null || value === undefined || value === "" ? null : String(value);

/** A single query parameter (repeated parameters: the last one, like PHP). */
function param(sp: SearchParams, name: string): string | undefined {
  const value = sp[name];
  return Array.isArray(value) ? value.at(-1) : value;
}

/** SQLite `COLLATE NOCASE` (ASCII case folding). */
function byNameNoCase(a: { name: string }, b: { name: string }): number {
  const fold = (s: string) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const x = fold(a.name);
  const y = fold(b.name);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Legacy `BoolVal` of a user setting. */
function boolSetting(value: unknown): boolean {
  if (typeof value === "string") return ["1", "true", "on", "yes"].includes(value.toLowerCase());
  return Boolean(value);
}

function dateCell(ctx: RequestContext, value: unknown, dateOnly = false): DateCell | null {
  const text = textOrNull(value);
  if (text === null) return null;
  return { text, relative: formatTimeago(text, ctx.clock.now(), { dateOnly }).relative };
}

/** User setting `chores_due_soon_days` (legacy default 5). */
async function dueSoonDays(ctx: RequestContext): Promise<number> {
  const value = await ctx.userSettings.get("chores_due_soon_days");
  const n = Number(value);
  return value === null || value === "" || !Number.isFinite(n) ? 5 : n;
}

async function userOptions(ctx: RequestContext): Promise<UserOption[]> {
  const users = await getUsersAsDto(ctx);
  return users.map((u) => ({
    id: num(u.id),
    username: String(u.username ?? ""),
    first_name: textOrNull(u.first_name),
    last_name: textOrNull(u.last_name),
    display_name: String(u.display_name ?? ""),
  }));
}

/** `users ORDER BY username` (tracking page and journal). */
async function usersByUsername(ctx: RequestContext): Promise<UserOption[]> {
  return (await userOptions(ctx)).sort((a, b) =>
    a.username < b.username ? -1 : a.username > b.username ? 1 : 0,
  );
}

async function chores(ctx: RequestContext, activeOnly: boolean): Promise<Row[]> {
  const rows = (await createRepository(ctx).find(
    "chores",
    activeOnly ? { active: 1 } : undefined,
  )) as unknown as Row[];
  return rows.sort((a, b) => byNameNoCase({ name: String(a.name) }, { name: String(b.name) }));
}

const assignmentsOn = (ctx: RequestContext) => ctx.config.isFeatureEnabled("CHORES_ASSIGNMENTS");

/** Port of `ChoresController::Overview`. */
export async function loadChoresOverview(
  ctx: RequestContext,
  sp: SearchParams,
): Promise<ChoresOverviewData> {
  const [days, swap, current, all, users] = await Promise.all([
    dueSoonDays(ctx),
    ctx.userSettings.get("chores_overview_swap_tracking_buttons"),
    getCurrent(ctx),
    chores(ctx, false),
    userOptions(ctx),
  ]);
  const byId = new Map(all.map((c) => [num(c.id), c]));
  const now = ctx.clock.nowLocalString();
  const dueSoonLimit = sqliteDatetime(now, `+${days} days`) ?? now;
  const userId = ctx.user?.id ?? null;

  const rows = current.map((c) => {
    const choreId = num(c.chore_id);
    const chore = byId.get(choreId);
    const dateOnly = num(c.track_date_only) === 1;
    const next = textOrNull(c.next_estimated_execution_time);
    const assignedId = numOrNull(c.next_execution_assigned_to_user_id);
    return {
      chore_id: choreId,
      chore_name: String(chore?.name ?? c.chore_name ?? ""),
      period_type: String(chore?.period_type ?? ""),
      track_date_only: dateOnly,
      next_estimated_execution_time: next,
      next: dateCell(ctx, next, dateOnly),
      last_tracked_time: textOrNull(c.last_tracked_time),
      last: dateCell(ctx, c.last_tracked_time, dateOnly),
      assigned_user_id: assignedId,
      assigned_user_name:
        assignedId === null ? null : (users.find((u) => u.id === assignedId)?.display_name ?? null),
      is_rescheduled: num(c.is_rescheduled) === 1,
      is_reassigned: num(c.is_reassigned) === 1,
      due_type: choreDueType(next, now, days, dueSoonLimit),
      rescheduled_date: textOrNull(chore?.rescheduled_date),
    };
  });

  const count = (pred: (r: (typeof rows)[number]) => boolean) => rows.filter(pred).length;
  const userParam = param(sp, "user");
  return {
    rows,
    users,
    currentUserId: userId,
    dueSoonDays: days,
    swapTrackingButtons: boolSetting(swap),
    assignments: assignmentsOn(ctx),
    counts: {
      overdue: count((r) => r.due_type === "overdue"),
      duetoday: count((r) => r.due_type === "duetoday"),
      duesoon: count((r) => r.due_type === "duetoday" || r.due_type === "duesoon"),
      assignedToMe: count((r) => userId !== null && r.assigned_user_id === userId),
    },
    userFilter: userParam !== undefined && phpFilterInt(userParam) ? userParam.trim() : "",
  };
}

/** Port of `ChoresController::TrackChoreExecution`. */
export async function loadChoreTracking(ctx: RequestContext): Promise<ChoreTrackingData> {
  const [active, users] = await Promise.all([chores(ctx, true), usersByUsername(ctx)]);
  return {
    chores: active.map((c) => ({
      id: num(c.id),
      name: String(c.name ?? ""),
      period_type: String(c.period_type ?? ""),
      track_date_only: num(c.track_date_only) === 1,
    })),
    users,
    currentUserId: ctx.user?.id ?? null,
    assignments: assignmentsOn(ctx),
  };
}

/** Port of `ChoresController::Journal` (`months`, `chore`, `embedded` query parameters). */
export async function loadChoresJournal(
  ctx: RequestContext,
  sp: SearchParams,
): Promise<ChoresJournalData> {
  const monthsParam = param(sp, "months");
  const choreParam = param(sp, "chore");
  const months =
    monthsParam !== undefined && phpFilterInt(monthsParam) ? Number(monthsParam.trim()) : 12;
  const choreId =
    choreParam !== undefined && phpFilterInt(choreParam) ? Number(choreParam.trim()) : null;

  // tracked_time > DATE(DATE('now', 'localtime'), '-N months')
  const since = sqliteDatetime(ctx.clock.today(), `${-months} months`)?.slice(0, 10) ?? "";

  const [log, all, users] = await Promise.all([
    createRepository(ctx).find("chores_log", choreId === null ? undefined : { chore_id: choreId }),
    chores(ctx, false),
    usersByUsername(ctx),
  ]);
  const byId = new Map(all.map((c) => [num(c.id), c]));

  const rows = (log as unknown as Row[])
    .filter((l) => String(l.tracked_time ?? "") > since)
    .sort((a, b) => (String(a.tracked_time) < String(b.tracked_time) ? 1 : -1))
    .map((l) => {
      const chore = byId.get(num(l.chore_id));
      const dateOnly = num(chore?.track_date_only) === 1;
      const scheduled = textOrNull(l.scheduled_execution_time);
      const skipped = num(l.skipped) === 1;
      const tracked = String(l.tracked_time ?? "");
      const doneBy = numOrNull(l.done_by_user_id);
      const user = doneBy === null || doneBy === 0 ? undefined : users.find((u) => u.id === doneBy);
      return {
        id: num(l.id),
        chore_id: num(l.chore_id),
        chore_name: String(chore?.name ?? ""),
        tracked_time: tracked,
        tracked: dateCell(ctx, tracked, dateOnly) ?? { text: tracked, relative: "" },
        scheduled: dateCell(ctx, scheduled, dateOnly),
        created: dateCell(ctx, l.row_created_timestamp) ?? { text: "", relative: "" },
        done_by: user?.display_name ?? "Unknown",
        undone: num(l.undone) === 1,
        undone_on: num(l.undone) === 1 ? dateCell(ctx, l.undone_timestamp) : null,
        skipped,
        late: scheduled !== null && !skipped && tracked > scheduled,
      };
    });

  return {
    rows,
    chores: all
      .filter((c) => num(c.active) === 1)
      .map((c) => ({ id: num(c.id), name: String(c.name ?? "") })),
    choreId: choreId === null ? "" : String(choreId),
    months: String(months),
    embedded: sp.embedded !== undefined,
    assignments: assignmentsOn(ctx),
  };
}

/** Port of `ChoresController::ChoresList` (`include_disabled`). */
export async function loadChoresList(
  ctx: RequestContext,
  includeDisabled: boolean,
): Promise<ChoresListRow[]> {
  return (await chores(ctx, !includeDisabled)).map((c) => ({
    id: num(c.id),
    name: String(c.name ?? ""),
    period_type: String(c.period_type ?? ""),
    description: textOrNull(c.description),
    active: num(c.active ?? 1),
  }));
}

function toFormRow(c: Row): ChoreFormRow {
  return {
    id: num(c.id),
    name: String(c.name ?? ""),
    description: textOrNull(c.description),
    active: num(c.active ?? 1),
    period_type: String(c.period_type ?? ""),
    period_days: numOrNull(c.period_days),
    period_config: textOrNull(c.period_config),
    period_interval: numOrNull(c.period_interval),
    start_date: textOrNull(c.start_date),
    assignment_type: textOrNull(c.assignment_type),
    assignment_config: textOrNull(c.assignment_config),
    track_date_only: num(c.track_date_only),
    rollover: num(c.rollover),
    consume_product_on_execution: num(c.consume_product_on_execution),
    product_id: numOrNull(c.product_id),
    product_amount: numOrNull(c.product_amount),
  };
}

/**
 * Port of `ChoresController::ChoreEditForm`; `null` for an unknown chore id. Also answers the
 * form's `objects/chores_log?limit=1&query[]=chore_id=<id>` call (start date locked once tracked).
 */
export async function loadChoreForm(
  ctx: RequestContext,
  choreId: number | "new",
): Promise<ChoreFormData | null> {
  const repo = createRepository(ctx);
  let chore: ChoreFormRow | null = null;
  let tracked = false;
  if (choreId !== "new") {
    const row = (await repo.findById("chores", choreId)) as unknown as Row | null;
    if (!row) return null;
    chore = toFormRow(row);
    tracked = (await repo.count("chores_log", { chore_id: choreId })) > 0;
  }
  const [users, products, units] = await Promise.all([
    userOptions(ctx),
    getReadModel("products_view").query(ctx) as unknown as Promise<Row[]>,
    repo.find("quantity_units") as unknown as Promise<Row[]>,
  ]);
  const unitName = new Map(units.map((u) => [num(u.id), String(u.name ?? "")]));
  return {
    chore,
    tracked,
    users,
    products: products
      .map((p) => ({
        id: num(p.id),
        name: String(p.name ?? ""),
        barcodes: textOrNull(p.barcodes),
        qu_stock_name: unitName.get(num(p.qu_id_stock)) ?? "",
      }))
      .sort(byNameNoCase),
    assignments: assignmentsOn(ctx),
    stock: ctx.config.isFeatureEnabled("STOCK"),
  };
}

export type { NamedOption };
