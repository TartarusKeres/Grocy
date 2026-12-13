// Owner WP: P2-13
import "server-only";

import type { Repository } from "@/server/contracts";
import { compareStored, sqlEquals, type StoredValue } from "@/server/services/quantity-units";
import {
  col,
  groupKey,
  ifNull,
  is,
  max,
  num,
  out,
  type Raw,
} from "@/server/services/stock/queries/sql";

import {
  sqliteDate,
  sqliteDatetime,
  sqliteJulianDay,
  sqliteNumberText,
  sqliteTimeOfDay,
} from "./sqlite-date";

/**
 * The chore views computed in TypeScript from raw stored values with SQLite semantics (`''` is
 * not NULL, text dates compare as text). Every function returns output rows (`''` → `null`,
 * legacy column order). Legacy SQL: the headers of `@/server/readmodels/chores_*.ts`.
 */

export interface ChoreData {
  readonly chores: readonly Raw[];
  readonly log: readonly Raw[];
  readonly users: readonly Raw[];
}

export async function loadChoreData(repo: Repository): Promise<ChoreData> {
  const [chores, log, users] = [
    await repo.find("chores"),
    await repo.find("chores_log"),
    await repo.find("users"),
  ];
  return {
    chores: chores as unknown as Raw[],
    log: log as unknown as Raw[],
    users: users as unknown as Raw[],
  };
}

type Row = Record<string, StoredValue>;

const sortBy =
  (...cols: string[]) =>
  (a: Row, b: Row): number => {
    for (const c of cols) {
      const d = compareStored(a[c] ?? null, b[c] ?? null);
      if (d !== 0) return d;
    }
    return 0;
  };

/** `chores_assigned_users_resolved`. */
export function choresAssignedUsersResolved(d: ChoreData): Row[] {
  const rows: Row[] = [];
  for (const c of d.chores) {
    if (!is(col(c, "active"), 1)) continue;
    const config = col(c, "assignment_config");
    if (config === null) continue;
    // ',' || config || ',' LIKE '%,' || id || ',%' (LIKE is ASCII case-insensitive).
    const haystack = `,${String(config)},`.toLowerCase();
    for (const u of d.users) {
      const id = col(u, "id");
      if (id === null) continue;
      if (haystack.includes(`,${String(id).toLowerCase()},`)) {
        rows.push({ chore_id: col(c, "id"), user_id: id });
      }
    }
  }
  return rows;
}

/** `chores_execution_users_statistics`. */
export function choresExecutionUsersStatistics(d: ChoreData): Row[] {
  const rows: Row[] = [];
  const seen = new Set<string>();
  for (const r of choresAssignedUsersResolved(d)) {
    const key = groupKey([r.chore_id!, r.user_id!]);
    if (seen.has(key)) continue;
    seen.add(key);
    const count = d.log.filter(
      (l) =>
        sqlEquals(col(l, "chore_id"), r.chore_id!) &&
        sqlEquals(col(l, "done_by_user_id"), r.user_id!) &&
        is(col(l, "undone"), 0),
    ).length;
    rows.push({
      id: r.chore_id!,
      chore_id: r.chore_id!,
      user_id: r.user_id!,
      execution_count: count,
    });
  }
  return rows.sort(sortBy("chore_id", "user_id"));
}

/** `chores_execution_timeline`. */
export function choresExecutionTimeline(d: ChoreData): Row[] {
  const done = d.log.filter((l) => is(col(l, "undone"), 0));
  return done.map((cl) => {
    const tracked = col(cl, "tracked_time");
    const before = max(
      done
        .filter(
          (l) =>
            sqlEquals(col(l, "chore_id"), col(cl, "chore_id")) &&
            tracked !== null &&
            col(l, "tracked_time") !== null &&
            compareStored(col(l, "tracked_time"), tracked) < 0,
        )
        .map((l) => col(l, "tracked_time")),
    );
    const a = sqliteJulianDay(tracked);
    const b = sqliteJulianDay(before);
    return {
      chore_id: col(cl, "chore_id"),
      tracked_time: out(tracked),
      tracked_time_before: out(before),
      frequency_hours: a === null || b === null ? null : Math.trunc((a - b) * 24),
    };
  });
}

/** `chores_execution_average_frequency`. */
export function choresExecutionAverageFrequency(d: ChoreData): Row[] {
  const groups = new Map<string, { chore_id: StoredValue; values: number[] }>();
  for (const t of choresExecutionTimeline(d)) {
    const key = groupKey([t.chore_id!]);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { chore_id: t.chore_id!, values: [] }));
    if (t.frequency_hours !== null && t.frequency_hours !== undefined) {
      g.values.push(t.frequency_hours as number);
    }
  }
  return [...groups.values()]
    .map((g) => ({
      chore_id: g.chore_id,
      average_frequency_hours:
        g.values.length === 0 ? null : g.values.reduce((s, v) => s + v, 0) / g.values.length,
    }))
    .sort(sortBy("chore_id"));
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** SQL `'+' || CAST(x AS TEXT) || unit` (NULL stays NULL). */
function plus(value: number | null, unit: string): string | null {
  return value === null ? null : `+${sqliteNumberText(value)}${unit}`;
}

/** SQL `SUBSTR(text, start, length)` for a 1-based positive start or a negative start. */
function substr(value: StoredValue, start: number, length?: number): string | null {
  if (value === null) return null;
  const text = String(value);
  const from = start > 0 ? start - 1 : Math.max(0, text.length + start);
  return length === undefined ? text.slice(from) : text.slice(from, from + length);
}

function concat(...parts: (string | null)[]): string | null {
  return parts.some((p) => p === null) ? null : parts.join("");
}

/** The inner `next_estimated_execution_time` of `chores_current` (before rollover). */
function nextEstimated(
  h: Raw,
  lastTracked: StoredValue,
  logs: readonly Raw[],
  averages: ReadonlyMap<string, StoredValue>,
): StoredValue {
  const rescheduled = col(h, "rescheduled_date");
  if (rescheduled !== null && rescheduled !== "") return rescheduled;
  const periodType = col(h, "period_type");
  if (lastTracked === null && periodType !== null && !sqlEquals(periodType, "manually")) {
    return col(h, "start_date");
  }
  const interval = num(col(h, "period_interval"));
  switch (periodType) {
    case "manually":
      return null;
    case "hourly":
      return sqliteDatetime(lastTracked, plus(interval, " hour"));
    case "daily":
      return sqliteDatetime(
        concat(
          substr(sqliteDatetime(lastTracked, plus(interval, " days")), 1, 11),
          substr(col(h, "start_date"), -8),
        ),
      );
    case "weekly": {
      // Quirk kept: the subquery takes the latest log row including undone ones.
      const latest = max(
        logs
          .filter((l) => sqlEquals(col(l, "chore_id"), col(h, "id")))
          .map((l) => col(l, "tracked_time")),
      );
      const config = col(h, "period_config");
      if (config === null) return null;
      const weeks = interval === null ? null : (interval - 1) * 7;
      const candidates = WEEKDAYS.map((day, n) => ({ day, n }))
        .filter(({ day }) => String(config).includes(day))
        .map(({ n }) => sqliteDatetime(latest, "1 days", plus(weeks, " days"), `weekday ${n}`))
        .sort(compareStored);
      return candidates.length === 0 ? null : candidates[0]!;
    }
    case "monthly": {
      const days = num(col(h, "period_days"));
      return sqliteDatetime(
        lastTracked,
        "start of month",
        plus(interval, " month"),
        plus(days === null ? null : days - 1, " day"),
      );
    }
    case "yearly": {
      const next = sqliteDatetime(lastTracked, plus(interval, " years"));
      return sqliteDatetime(
        concat(substr(next, 1, 4), substr(col(h, "start_date"), 5, 6), substr(next, -9)),
      );
    }
    case "adaptive": {
      const average = num(ifNull(averages.get(groupKey([col(h, "id")])) ?? null, 0));
      return sqliteDatetime(lastTracked, plus(average, " hour"));
    }
    default:
      return null;
  }
}

/** `chores_current` at `now` (`DATETIME('now', 'localtime')`, `YYYY-MM-DD HH:MM:SS`). */
export function choresCurrent(d: ChoreData, now: string): Row[] {
  const averages = new Map(
    choresExecutionAverageFrequency(d).map((a) => [
      groupKey([a.chore_id!]),
      a.average_frequency_hours!,
    ]),
  );
  const today = now.slice(0, 10);
  const rows: Row[] = [];
  for (const h of d.chores) {
    if (!is(col(h, "active"), 1)) continue;
    const id = col(h, "id");
    const done = d.log.filter((l) => sqlEquals(col(l, "chore_id"), id) && is(col(l, "undone"), 0));
    const lastTracked = max(done.map((l) => col(l, "tracked_time")));
    const inner = nextEstimated(h, lastTracked, d.log, averages);
    const dateOnly = sqlEquals(ifNull(col(h, "track_date_only"), 0), 1);
    let next: StoredValue;
    if (is(col(h, "rollover"), 1) && inner !== null && compareStored(now, inner) > 0) {
      next = dateOnly
        ? sqliteDatetime(`${today} 23:59:59`)
        : sqliteDatetime(concat(today, " ", sqliteTimeOfDay(inner)));
    } else {
      next = dateOnly ? sqliteDatetime(concat(sqliteDate(inner), " 23:59:59")) : inner;
    }
    const rescheduled = col(h, "rescheduled_date");
    const reassigned = col(h, "rescheduled_next_execution_assigned_to_user_id");
    rows.push({
      id,
      chore_id: id,
      chore_name: out(col(h, "name")),
      last_tracked_time: out(lastTracked),
      next_estimated_execution_time: out(next),
      track_date_only: out(col(h, "track_date_only")),
      next_execution_assigned_to_user_id: out(col(h, "next_execution_assigned_to_user_id")),
      is_rescheduled: rescheduled !== null && rescheduled !== "" ? 1 : 0,
      is_reassigned: reassigned !== null && reassigned !== "" ? 1 : 0,
    });
  }
  return rows.sort(sortBy("id"));
}
