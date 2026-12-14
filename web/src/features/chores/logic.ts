// Owner WP: P5-16
/**
 * Pure helpers of the chores pages: the English labels of the legacy period and assignment type
 * constants, the explanation texts of the chore form (`choreform.js`), the weekly `period_config`
 * and the due status of the chores overview (`ChoresController::Overview`, `choresoverview.js`).
 */
import { sprintf } from "@/i18n";

/** Legacy `CHORE_PERIOD_TYPE_*` in the order of the form's select. */
export const PERIOD_TYPES = [
  "hourly",
  "daily",
  "manually",
  "monthly",
  "weekly",
  "yearly",
  "adaptive",
] as const;

/** Legacy `CHORE_ASSIGNMENT_TYPE_*` in the order of the form's select. */
export const ASSIGNMENT_TYPES = [
  "in-alphabetical-order",
  "no-assignment",
  "random",
  "who-least-did-first",
] as const;

const PERIOD_TYPE_LABELS: Readonly<Record<string, string>> = {
  hourly: "Hourly",
  daily: "Daily",
  manually: "Manually",
  monthly: "Monthly",
  weekly: "Weekly",
  yearly: "Yearly",
  adaptive: "Adaptive",
};

const ASSIGNMENT_TYPE_LABELS: Readonly<Record<string, string>> = {
  "in-alphabetical-order": "In alphabetical order",
  "no-assignment": "No assignment",
  random: "Random",
  "who-least-did-first": "Who least did first",
};

/** `$__t($periodType)`: unknown values are shown as stored. */
export function periodTypeLabel(type: string): string {
  return PERIOD_TYPE_LABELS[type] ?? type;
}

export function assignmentTypeLabel(type: string): string {
  return ASSIGNMENT_TYPE_LABELS[type] ?? type;
}

/** The weekday checkboxes of the weekly period type (values stored in `period_config`). */
export const WEEKDAYS = [
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
  { value: "saturday", label: "Saturday" },
  { value: "sunday", label: "Sunday" },
] as const;

/** Checked weekdays of a stored `period_config` (legacy splits on `,` and ticks matching ids). */
export function weekdaysOf(periodConfig: string | null | undefined): string[] {
  const known = new Set<string>(WEEKDAYS.map((d) => d.value));
  return (periodConfig ?? "").split(",").filter((d) => known.has(d));
}

/** `period_config` of the checked weekdays, in Monday…Sunday order (legacy DOM order). */
export function weekdaysConfig(checked: readonly string[]): string {
  return WEEKDAYS.filter((d) => checked.includes(d.value))
    .map((d) => d.value)
    .join(",");
}

const plural = (n: number, one: string, many: string) => sprintf(n === 1 ? one : many, n);

/** `#chore-schedule-info` of the chore form for a period type and interval. */
export function scheduleInfo(periodType: string, interval: number | null): string {
  const n = interval ?? 0;
  switch (periodType) {
    case "manually":
      return "This means the next execution of this chore is not scheduled";
    case "hourly":
      return plural(
        n,
        "This means the next execution of this chore is scheduled %s hour after the last execution",
        "This means the next execution of this chore is scheduled %s hours after the last execution",
      );
    case "daily":
      return plural(
        n,
        "This means the next execution of this chore is scheduled at the same time (based on the start date) every day",
        "This means the next execution of this chore is scheduled at the same time (based on the start date) every %s days",
      );
    case "weekly":
      return plural(
        n,
        "This means the next execution of this chore is scheduled every week on the selected weekdays",
        "This means the next execution of this chore is scheduled every %s weeks on the selected weekdays",
      );
    case "monthly":
      return plural(
        n,
        "This means the next execution of this chore is scheduled on the selected day every month",
        "This means the next execution of this chore is scheduled on the selected day every %s months",
      );
    case "yearly":
      return plural(
        n,
        "This means the next execution of this chore is scheduled every year on the same day (based on the start date)",
        "This means the next execution of this chore is scheduled every %s years on the same day (based on the start date)",
      );
    case "adaptive":
      return "This means the next execution of this chore is scheduled dynamically based on the past average execution frequency";
    default:
      return "";
  }
}

/** `#chore-assignment-type-info` of the chore form. */
export function assignmentInfo(assignmentType: string): string {
  switch (assignmentType) {
    case "no-assignment":
      return "This means the next execution of this chore will not be assigned to anyone";
    case "who-least-did-first":
      return "This means the next execution of this chore will be assigned to the one who executed it least";
    case "random":
      return "This means the next execution of this chore will be assigned randomly";
    case "in-alphabetical-order":
      return "This means the next execution of this chore will be assigned to the next one in alphabetical order";
    default:
      return "";
  }
}

/** Which inputs a period type shows (legacy `.period-type-<type>` groups). */
export function periodInputs(periodType: string): {
  days: boolean;
  weekdays: boolean;
  interval: boolean;
} {
  return {
    days: periodType === "monthly",
    weekdays: periodType === "weekly",
    interval: ["hourly", "daily", "weekly", "monthly", "yearly"].includes(periodType),
  };
}

/**
 * Values the legacy period type handler (`choreform.js`) sets before saving: `period_days` becomes
 * 1 except for monthly and hourly chores, `period_interval` 1 for manually and adaptive ones, and
 * `period_config` holds the weekdays of weekly chores only.
 */
export function normalisePeriod(values: {
  period_type: string;
  period_days: number | null;
  period_interval: number | null;
  weekdays: readonly string[];
}): { period_days: number | null; period_interval: number | null; period_config: string } {
  const t = values.period_type;
  return {
    period_days: t === "monthly" || t === "hourly" ? values.period_days : 1,
    period_interval: t === "manually" || t === "adaptive" ? 1 : values.period_interval,
    period_config: t === "weekly" ? weekdaysConfig(values.weekdays) : "",
  };
}

/**
 * Due status of an overview row, like `ChoresController::Overview` (text comparison of the
 * `YYYY-MM-DD HH:mm:ss` strings). `now` is the local time, `dueSoonLimit` = now + due soon days.
 */
export function choreDueType(
  next: string | null,
  now: string,
  dueSoonDays: number,
  dueSoonLimit: string,
): "overdue" | "duetoday" | "duesoon" | null {
  if (next === null || next === "") return null;
  if (next < now) return "overdue";
  if (next <= `${now.slice(0, 10)} 23:59:59`) return "duetoday";
  if (dueSoonDays > 0 && next <= dueSoonLimit) return "duesoon";
  return null;
}

/** Row filter of the overview's Status select: "Due soon" also matches chores due today. */
export function matchesStatus(dueType: string | null, filter: string): boolean {
  if (filter === "") return true;
  if (filter === "duesoon") return dueType === "duesoon" || dueType === "duetoday";
  return dueType === filter;
}

/** `tracked_time` posted by the overview's track buttons (`choresoverview.js`). */
export function overviewTrackedTime(options: {
  now: string;
  next: string | null;
  skipped: boolean;
  trackNow: boolean;
  dateOnly: boolean;
}): string {
  const useNext = (options.skipped || !options.trackNow) && options.next !== null;
  const time = useNext ? (options.next as string) : options.now;
  return options.dateOnly ? time.slice(0, 10) : time;
}
