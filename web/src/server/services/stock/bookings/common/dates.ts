// Owner WP: P2-07
import "server-only";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * `YYYY-MM-DD` plus `days` calendar days (legacy `date('Y-m-d', strtotime('+N days'))` and
 * `strtotime(date('Y-m-d') . ' + N days')`: both land on the same local calendar date).
 */
export function addDays(date: string, days: number): string {
  const m = ISO_DATE.exec(date);
  if (!m) throw new Error(`addDays: not a YYYY-MM-DD date: ${date}`);
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + Math.trunc(days)));
  return d.toISOString().slice(0, 10);
}

/** PHP loose `$value == null` for date/id strings: null, undefined and `''` count as "not given". */
export function isLooseNull(value: unknown): value is null | undefined | "" {
  return value === null || value === undefined || value === "";
}
