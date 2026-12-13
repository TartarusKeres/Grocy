// Owner WP: P5-15
/**
 * Pure date helpers of the meal plan grid (replacing FullCalendar's agendaWeek / agendaDay views):
 * ISO `YYYY-MM-DD` strings, computed in UTC so no time zone shifts a day.
 */

function toUtc(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(y!, m! - 1, d!);
  return date;
}

function toIso(date: Date): string {
  const y = String(date.getUTCFullYear()).padStart(4, "0");
  return `${y}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function addDays(day: string, days: number): string {
  const date = toUtc(day);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekday(day: string): number {
  return toUtc(day).getUTCDay();
}

/** First day of the week containing `day` that starts on `firstDay` (FullCalendar `firstDay`). */
export function weekStart(day: string, firstDay: number): string {
  return addDays(day, -((weekday(day) - firstDay + 7) % 7));
}

/** The shown days: the week containing `start` (week view) or `start` alone (day view). */
export function visibleDays(start: string, firstDay: number, dayView: boolean): string[] {
  if (dayView) return [start];
  const first = weekStart(start, firstDay);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** Column header, e.g. `Sun 1/11` (FullCalendar agendaWeek `ddd M/D`). */
export function dayHeader(day: string): string {
  const date = toUtc(day);
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
}

/** Title of the shown range, e.g. `Jan 11 – 17, 2026` or `January 11, 2026` (day view). */
export function rangeTitle(days: readonly string[]): string {
  const first = toUtc(days[0]!);
  const last = toUtc(days[days.length - 1]!);
  const m1 = MONTHS[first.getUTCMonth()]!;
  const m2 = MONTHS[last.getUTCMonth()]!;
  const y1 = first.getUTCFullYear();
  const y2 = last.getUTCFullYear();
  if (days.length === 1)
    return `${WEEKDAYS[first.getUTCDay()]}, ${m1} ${first.getUTCDate()}, ${y1}`;
  if (y1 !== y2) return `${m1} ${first.getUTCDate()}, ${y1} – ${m2} ${last.getUTCDate()}, ${y2}`;
  if (m1 !== m2) return `${m1} ${first.getUTCDate()} – ${m2} ${last.getUTCDate()}, ${y1}`;
  return `${m1} ${first.getUTCDate()} – ${last.getUTCDate()}, ${y1}`;
}

/** Query string of a meal plan view (legacy `start`, and `days=0` for the day view). */
export function mealPlanHref(start: string, dayView: boolean): string {
  return dayView ? `/mealplan?start=${start}&days=0` : `/mealplan?start=${start}`;
}
