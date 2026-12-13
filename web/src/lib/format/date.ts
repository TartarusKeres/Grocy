// Owner WP: P1-10
/**
 * Date formatting with the fixed `en` locale (ADR-011): the contextual "timeago" texts of
 * `RefreshContextualTimeago` in `public/js/grocy.js` (moment `fromNow`), using date-fns.
 * Isomorphic: callers pass `now` (server code: `clock.now()`).
 */
import { format, isValid, parseISO } from "date-fns";

/** Legacy marker for "never expires / never due". */
export const NEVER_DATE = "2999-12-31";
/** Legacy marker for "unknown date". */
export const UNKNOWN_DATE = "2888-12-31";

/** Parses a legacy local `YYYY-MM-DD[ HH:mm:ss]` string; `null` if it is invalid. */
export function parseLocalDateTime(value: string | null | undefined): Date | null {
  if (!value || value.length < 10) {
    return null;
  }
  const date = parseISO(value);
  return isValid(date) ? date : null;
}

/** `YYYY-MM-DD` of a date in local time. */
export function formatDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** `YYYY-MM-DD HH:mm:ss` of a date in local time (legacy DB format). */
export function formatDateTime(date: Date): string {
  return format(date, "yyyy-MM-dd HH:mm:ss");
}

/** moment's English `l LT` (print timestamps of the location content sheet and shopping list). */
export function formatPrintTimestamp(date: Date): string {
  return format(date, "M/d/yyyy h:mm a");
}

const MS_PER_DAY = 864e5;

function relativeUnit(diffMs: number): string {
  // moment 2.x `relativeTime` with its default thresholds (ss 44, s 45, m 45, h 22, d 26, M 11).
  const ms = Math.abs(diffMs);
  const days = ms / MS_PER_DAY;
  const seconds = Math.round(ms / 1000);
  const minutes = Math.round(ms / 6e4);
  const hours = Math.round(ms / 36e5);
  const roundedDays = Math.round(days);
  const months = Math.round((days * 4800) / 146097);
  const years = Math.round((days * 400) / 146097);

  if (seconds < 45) return "a few seconds";
  if (minutes <= 1) return "a minute";
  if (minutes < 45) return `${minutes} minutes`;
  if (hours <= 1) return "an hour";
  if (hours < 22) return `${hours} hours`;
  if (roundedDays <= 1) return "a day";
  if (roundedDays < 26) return `${roundedDays} days`;
  if (months <= 1) return "a month";
  if (months < 11) return `${months} months`;
  if (years <= 1) return "a year";
  return `${years} years`;
}

/** moment `duration(ms).humanize()` in English: `5 days`, `a month`, `2 years`. */
export function humanizeDuration(ms: number): string {
  return relativeUnit(ms);
}

/** moment `fromNow()` in English: `in 5 days`, `a month ago`, `a few seconds ago`. */
export function formatRelativeTime(date: Date, now: Date): string {
  const diff = date.getTime() - now.getTime();
  const unit = relativeUnit(diff);
  return diff > 0 ? `in ${unit}` : `${unit} ago`;
}

export interface Timeago {
  /** Text of the date element in front of the `<time>` element. */
  readonly date: string;
  /** Text of the `<time class="timeago">` element. */
  readonly relative: string;
}

/**
 * Port of `RefreshContextualTimeago` for one `<time class="timeago">` and the date shown before it:
 * `2999-12-31` → "Never", `2888-12-31` → "Unknown", today → "Today", else `fromNow()`.
 * `dateOnly` (`timeago-date-only`) cuts the shown date to `YYYY-MM-DD`.
 */
export function formatTimeago(
  timestamp: string | null | undefined,
  now: Date,
  options: { dateOnly?: boolean } = {},
): Timeago {
  const text = timestamp ?? "";
  const shown = options.dateOnly ? text.substring(0, 10) : text;
  const date = parseLocalDateTime(timestamp);
  if (date === null) {
    return { date: shown, relative: "" };
  }
  const day = text.substring(0, 10);
  if (day === NEVER_DATE) {
    return { date: "Never", relative: "" };
  }
  if (day === UNKNOWN_DATE) {
    return { date: "Unknown", relative: "" };
  }
  if (day === formatDate(now)) {
    return { date: shown, relative: "Today" };
  }
  return { date: shown, relative: formatRelativeTime(date, now) };
}
