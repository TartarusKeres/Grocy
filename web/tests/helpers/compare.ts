// Owner WP: P1-12

/**
 * Row comparison with the harness rules (`oracle/harness/README.md`, "Normalisation and comparison
 * rules", rule 1): numbers numerically with a relative tolerance of 1e-9 (`1` = `1.0`), everything
 * else strict (`"1"` is not `1`, `null` is not a missing key, `''` is not `null`).
 */

export const FLOAT_TOLERANCE = 1e-9;

export type Row = Readonly<Record<string, unknown>>;

export function numbersEqual(a: number, b: number): boolean {
  if (a === b) return true;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return Number.isNaN(a) && Number.isNaN(b);
  return Math.abs(a - b) <= FLOAT_TOLERANCE * Math.max(1, Math.abs(a), Math.abs(b));
}

export function valuesEqual(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return numbersEqual(a, b);
  if (a instanceof Uint8Array && b instanceof Uint8Array) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }
  return a === b;
}

/** Same keys (order ignored) and equal values. */
export function rowsEqual(a: Row, b: Row): boolean {
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.hasOwn(b, k) && valuesEqual(a[k], b[k]));
}

/** Differences between two row lists. */
export interface RowDiff {
  /** Expected rows without a match in `actual`. */
  readonly missing: Row[];
  /** Actual rows without a match in `expected`. */
  readonly extra: Row[];
}

/**
 * Compares two row lists. `ordered: false` (default) compares them as multisets; `ordered: true`
 * compares position by position (a mismatch at index i lists both rows).
 */
export function diffRows(
  expected: readonly Row[],
  actual: readonly Row[],
  options: { readonly ordered?: boolean } = {},
): RowDiff {
  const missing: Row[] = [];
  const extra: Row[] = [];
  if (options.ordered) {
    const n = Math.max(expected.length, actual.length);
    for (let i = 0; i < n; i++) {
      const e = expected[i];
      const a = actual[i];
      if (e && a && rowsEqual(e, a)) continue;
      if (e) missing.push(e);
      if (a) extra.push(a);
    }
    return { missing, extra };
  }
  const unmatched = [...actual];
  for (const e of expected) {
    const index = unmatched.findIndex((a) => rowsEqual(e, a));
    if (index === -1) missing.push(e);
    else unmatched.splice(index, 1);
  }
  extra.push(...unmatched);
  return { missing, extra };
}

const MAX_LISTED = 10;

/** A readable report of a {@link RowDiff}, or `undefined` when there is no difference. */
export function formatRowDiff(title: string, diff: RowDiff): string | undefined {
  if (diff.missing.length === 0 && diff.extra.length === 0) return undefined;
  const list = (label: string, rows: Row[]) =>
    rows.length === 0
      ? []
      : [
          `  ${label} (${rows.length}):`,
          ...rows.slice(0, MAX_LISTED).map((r) => `    ${JSON.stringify(r)}`),
          ...(rows.length > MAX_LISTED ? [`    … ${rows.length - MAX_LISTED} more`] : []),
        ];
  return [
    `${title}:`,
    ...list("expected (legacy) but not found", diff.missing),
    ...list("found but not expected", diff.extra),
  ].join("\n");
}
