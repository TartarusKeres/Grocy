// Owner WP: P4-03
/**
 * Pure logic of the legacy date/time picker (`public/viewjs/components/datetimepicker.js`,
 * `datetimepicker2.js` is an identical copy): strict parsing in the picker's format, the typed
 * shorthands and arrow-key steps of its `keyup` handler, and its custom validation.
 * `now` is always passed in (tests use a fixed instant).
 */
import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  endOfMonth,
  format as formatDateFns,
  isBefore,
  isValid,
} from "date-fns";

import { NEVER_DATE } from "@/lib/format";

/** The two moment formats legacy pickers use. */
export type DatePickerFormat = "YYYY-MM-DD" | "YYYY-MM-DD HH:mm:ss";

export const DATE_FORMAT: DatePickerFormat = "YYYY-MM-DD";
export const DATETIME_FORMAT: DatePickerFormat = "YYYY-MM-DD HH:mm:ss";

/** Legacy `moment('2999-12-31 23:59:59')`: the "never overdue" value (`x` shorthand, max date). */
export const NEVER_DATETIME = `${NEVER_DATE} 23:59:59`;

const PATTERNS: Record<DatePickerFormat, RegExp> = {
  "YYYY-MM-DD": /^(\d{4})-(\d{2})-(\d{2})$/,
  "YYYY-MM-DD HH:mm:ss": /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/,
};

const FNS_FORMATS: Record<DatePickerFormat, string> = {
  "YYYY-MM-DD": "yyyy-MM-dd",
  "YYYY-MM-DD HH:mm:ss": "yyyy-MM-dd HH:mm:ss",
};

/** `moment(value, format, true)`: strict parse in local time; `null` when invalid. */
export function parseStrict(value: string, format: DatePickerFormat): Date | null {
  const match = PATTERNS[format].exec(value);
  if (!match) {
    return null;
  }
  const [y, mo, d, h = 0, mi = 0, s = 0] = match.slice(1).map(Number) as number[];
  const date = new Date(y!, mo! - 1, d!, h, mi, s);
  date.setFullYear(y!); // years < 100
  return isValid(date) && formatValue(date, format) === value ? date : null;
}

/** `moment(date).format(format)`. */
export function formatValue(date: Date, format: DatePickerFormat): string {
  return formatDateFns(date, FNS_FORMATS[format]);
}

/** Loose `moment(value)` for legacy `YYYY-MM-DD[ HH:mm:ss]` strings (initial values, limits). */
export function parseLoose(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const date =
    parseStrict(value, DATETIME_FORMAT) ??
    parseStrict(value, DATE_FORMAT) ??
    parseStrict(value.replace("T", " ").substring(0, 19), DATETIME_FORMAT);
  return date;
}

/**
 * Legacy start value: `initWithNow` → now, a non-empty `initialValue` wins (moment parsed and
 * re-formatted), else empty.
 */
export function initialPickerValue(options: {
  format: DatePickerFormat;
  now: Date;
  initWithNow?: boolean;
  initialValue?: string | null;
}): string {
  const { format, now, initWithNow, initialValue } = options;
  if (initialValue) {
    const date = parseLoose(initialValue);
    return date ? formatValue(date, format) : initialValue;
  }
  return initWithNow ? formatValue(now, format) : "";
}

/** Result of a shorthand or arrow key: the new value, and whether focus moves to the next input. */
export interface PickerStep {
  readonly value: string;
  readonly focusNext: boolean;
}

const MM_DD = /^\d{4}$/;
const YYYY_MM_DD = /^\d{8}$/;
const YYYY_MM_END = /^(\d{4})(\d{2})[eE+]$/;

/**
 * The typed shorthands of the legacy `keyup` handler, checked on every value change:
 * - `x` / `X` → never overdue (`2999-12-31[ 23:59:59]`)
 * - `+n` / `-n` followed by `d`, `m` or `y` → now ± n days/months/years
 * - `MMDD` → that day this year, next year if it is before now (today too: midnight is past)
 * - `YYYYMMDD` → `YYYY-MM-DD` (as text, whatever the format)
 * - `YYYYMMe` / `YYYYMM+` → end of that month
 * Every shorthand moves focus to the next input. `null` = no shorthand.
 */
export function applyTypedShorthand(
  value: string,
  format: DatePickerFormat,
  now: Date,
): PickerStep | null {
  if (value === "x" || value === "X") {
    return {
      value: formatValue(parseStrict(NEVER_DATETIME, DATETIME_FORMAT)!, format),
      focusNext: true,
    };
  }
  if (value.startsWith("+") || value.startsWith("-")) {
    const unit = value.slice(-1).toLowerCase();
    if (unit !== "d" && unit !== "m" && unit !== "y") {
      return null;
    }
    // Legacy Number.parseInt: "+1.5d" → 1, "+d" → NaN (moment then yields an invalid date; we ignore it).
    let n = Number.parseInt(value.substring(1, value.length - 1), 10);
    if (Number.isNaN(n)) {
      return null;
    }
    if (value.startsWith("-")) {
      n = -n;
    }
    const add = unit === "d" ? addDays : unit === "m" ? addMonths : addYears;
    return { value: formatValue(add(now, n), format), focusNext: true };
  }
  if (MM_DD.test(value)) {
    const month = Number.parseInt(value.substring(0, 2), 10);
    if (month >= 1 && month <= 12) {
      let date = parseStrict(
        `${now.getFullYear()}-${value.substring(0, 2)}-${value.substring(2, 4)}`,
        DATE_FORMAT,
      );
      if (date === null) {
        return null;
      }
      if (isBefore(date, now)) {
        date = addYears(date, 1);
      }
      return { value: formatValue(date, format), focusNext: true };
    }
  }
  if (YYYY_MM_DD.test(value)) {
    return {
      value: value.replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3"),
      focusNext: true,
    };
  }
  const monthEnd = YYYY_MM_END.exec(value);
  if (monthEnd) {
    const start = parseStrict(`${monthEnd[1]}-${monthEnd[2]}-01`, DATE_FORMAT);
    if (start === null) {
      return null;
    }
    const end = endOfMonth(start);
    return { value: formatValue(end, format), focusNext: true };
  }
  return null;
}

export type ArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

export function isArrowKey(key: string): key is ArrowKey {
  return key === "ArrowUp" || key === "ArrowDown" || key === "ArrowLeft" || key === "ArrowRight";
}

/**
 * Arrow keys of the legacy `keyup` handler:
 * - empty input → now, focus moves to the next input
 * - Up/Down → -1/+1 day, Left/Right → -1/+1 week
 * - with Shift: Up/Down → -1/+1 month, Left/Right → -1/+1 year
 * `null` when the value is neither empty nor a valid date in the format.
 */
export function applyArrowKey(
  value: string,
  key: ArrowKey,
  shiftKey: boolean,
  format: DatePickerFormat,
  now: Date,
): PickerStep | null {
  if (value.length === 0) {
    return { value: formatValue(now, format), focusNext: true };
  }
  const date = parseStrict(value, format);
  if (date === null) {
    return null;
  }
  const back = key === "ArrowUp" || key === "ArrowLeft";
  const n = back ? -1 : 1;
  const vertical = key === "ArrowUp" || key === "ArrowDown";
  const add = shiftKey ? (vertical ? addMonths : addYears) : vertical ? addDays : addWeeks;
  return { value: formatValue(add(date, n), format), focusNext: false };
}

export interface DateValidationOptions {
  readonly format: DatePickerFormat;
  readonly required?: boolean;
  /** Legacy `limitEndToNow`: dates after now are invalid. */
  readonly limitEndToNow?: boolean;
  /** Legacy `limitStartToNow`: dates before now are invalid. */
  readonly limitStartToNow?: boolean;
  readonly now: Date;
}

/**
 * The picker's custom validity: `true` when valid. Empty is valid unless `required`; text that is
 * not a date in the format is invalid; then the now-limits apply.
 */
export function isValidPickerValue(value: string, options: DateValidationOptions): boolean {
  const date = parseStrict(value, options.format);
  if (date === null) {
    return value === "" && !options.required;
  }
  if (options.limitEndToNow && date.getTime() > options.now.getTime()) {
    return false;
  }
  if (options.limitStartToNow && date.getTime() < options.now.getTime()) {
    return false;
  }
  return true;
}

/** Legacy `earlierThanInfoLimit`: whether the (valid) value lies before the limit. */
export function isEarlierThan(value: string, format: DatePickerFormat, limit: string): boolean {
  const date = parseStrict(value, format);
  const limitDate = parseLoose(limit);
  return date !== null && limitDate !== null && isBefore(date, limitDate);
}
