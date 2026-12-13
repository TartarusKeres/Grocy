// Owner WP: P5-11
/**
 * The preset ranges of the legacy spendings daterangepicker (`stockreportspendings.js`), computed
 * from a `YYYY-MM-DD` "today" like moment's `startOf`/`endOf`/`subtract` (calendar arithmetic).
 */

export interface DateRange {
  readonly start: string;
  readonly end: string;
}

function parts(date: string): [number, number, number] {
  return date.split("-").map(Number) as [number, number, number];
}

function iso(y: number, m: number, d: number): string {
  const t = new Date(Date.UTC(2000, 0, 1));
  t.setUTCFullYear(y, m - 1, d);
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

function addDays(date: string, days: number): string {
  const [y, m, d] = parts(date);
  return iso(y, m, d + days);
}

/** First and last day of the month `offset` months from `today`'s month. */
export function monthRange(today: string, offset = 0): DateRange {
  const [y, m] = parts(today);
  return { start: iso(y, m + offset, 1), end: iso(y, m + offset + 1, 0) };
}

function yearRange(today: string, offset = 0): DateRange {
  const y = parts(today)[0] + offset;
  return { start: iso(y, 1, 1), end: iso(y, 12, 31) };
}

/** Legacy `ranges` in their order, with their English labels. */
export function dateRangePresets(today: string): readonly (DateRange & { label: string })[] {
  const yesterday = addDays(today, -1);
  return [
    { label: "Today", start: today, end: today },
    { label: "Yesterday", start: yesterday, end: yesterday },
    { label: "Last 7 days", start: addDays(today, -6), end: today },
    { label: "Last 14 days", start: addDays(today, -13), end: today },
    { label: "Last 30 days", start: addDays(today, -29), end: today },
    { label: "This month", ...monthRange(today) },
    { label: "Last month", ...monthRange(today, -1) },
    { label: "This year", ...yearRange(today) },
    { label: "Last year", ...yearRange(today, -1) },
  ];
}
