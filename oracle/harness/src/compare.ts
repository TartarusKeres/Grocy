import { formatPath, matchesPath, parsePath, type PathKey, type Segment } from "./jsonpath.ts";

/** Numbers are equal when they differ by at most this, relative to their magnitude (min. 1). */
export const FLOAT_TOLERANCE = 1e-9;

export type DiffKind = "missing" | "extra" | "type" | "value" | "length" | "unmatched";

export interface Diff {
  /** JSONPath of the difference, prefixed with where it is (`body`, `headers`, `status` …). */
  path: string;
  kind: DiffKind;
  expected?: unknown;
  actual?: unknown;
  message?: string;
}

export interface CompareOptions {
  /** `true`: every array is compared as a multiset. A list: only arrays at these JSONPaths. */
  unordered?: boolean | string[];
}

interface Ctx {
  unorderedAll: boolean;
  unorderedPatterns: Segment[][];
  prefix: string;
}

function typeOf(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

export function numbersEqual(a: number, b: number): boolean {
  if (a === b) return true;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return Number.isNaN(a) && Number.isNaN(b);
  return Math.abs(a - b) <= FLOAT_TOLERANCE * Math.max(1, Math.abs(a), Math.abs(b));
}

function where(ctx: Ctx, path: PathKey[]): string {
  const p = formatPath(path);
  return ctx.prefix ? `${ctx.prefix}${p.slice(1)}` : p;
}

function walk(expected: unknown, actual: unknown, path: PathKey[], ctx: Ctx, out: Diff[]): void {
  const te = typeOf(expected);
  const ta = typeOf(actual);
  if (te !== ta) {
    out.push({ path: where(ctx, path), kind: "type", expected, actual });
    return;
  }
  switch (te) {
    case "number":
      if (!numbersEqual(expected as number, actual as number)) {
        out.push({ path: where(ctx, path), kind: "value", expected, actual });
      }
      return;
    case "array":
      compareArrays(expected as unknown[], actual as unknown[], path, ctx, out);
      return;
    case "object": {
      const e = expected as Record<string, unknown>;
      const a = actual as Record<string, unknown>;
      for (const key of Object.keys(e)) {
        if (!Object.hasOwn(a, key)) {
          out.push({ path: where(ctx, [...path, key]), kind: "missing", expected: e[key] });
        } else {
          walk(e[key], a[key], [...path, key], ctx, out);
        }
      }
      for (const key of Object.keys(a)) {
        if (!Object.hasOwn(e, key)) {
          out.push({ path: where(ctx, [...path, key]), kind: "extra", actual: a[key] });
        }
      }
      return;
    }
    default:
      if (expected !== actual)
        out.push({ path: where(ctx, path), kind: "value", expected, actual });
  }
}

function isUnordered(path: PathKey[], ctx: Ctx): boolean {
  return ctx.unorderedAll || ctx.unorderedPatterns.some((p) => matchesPath(path, p));
}

function compareArrays(e: unknown[], a: unknown[], path: PathKey[], ctx: Ctx, out: Diff[]): void {
  if (!isUnordered(path, ctx)) {
    if (e.length !== a.length) {
      out.push({
        path: where(ctx, path),
        kind: "length",
        expected: e.length,
        actual: a.length,
        message: `array length ${a.length}, expected ${e.length}`,
      });
    }
    const n = Math.min(e.length, a.length);
    for (let i = 0; i < n; i++) walk(e[i], a[i], [...path, i], ctx, out);
    for (let i = n; i < e.length; i++)
      out.push({ path: where(ctx, [...path, i]), kind: "missing", expected: e[i] });
    for (let i = n; i < a.length; i++)
      out.push({ path: where(ctx, [...path, i]), kind: "extra", actual: a[i] });
    return;
  }
  // Multiset comparison: each expected element must match a distinct actual element.
  const used = new Array<boolean>(a.length).fill(false);
  const unmatched: number[] = [];
  e.forEach((item, i) => {
    const j = a.findIndex((cand, k) => !used[k] && deepEqual(item, cand, [...path, i], ctx));
    if (j >= 0) used[j] = true;
    else unmatched.push(i);
  });
  for (const i of unmatched) {
    out.push({
      path: where(ctx, [...path, i]),
      kind: "unmatched",
      expected: e[i],
      message: "no equal element in the actual (unordered) array",
    });
  }
  used.forEach((u, k) => {
    if (!u) {
      out.push({
        path: where(ctx, [...path, k]),
        kind: "extra",
        actual: a[k],
        message: "element not in the expected (unordered) array",
      });
    }
  });
}

function deepEqual(e: unknown, a: unknown, path: PathKey[], ctx: Ctx): boolean {
  const out: Diff[] = [];
  walk(e, a, path, ctx, out);
  return out.length === 0;
}

/**
 * Semantic comparison of two JSON values: object key order is ignored, numbers are compared
 * numerically with FLOAT_TOLERANCE, everything else strictly (a string "1" is not the number 1),
 * array order is significant unless `unordered` says otherwise.
 */
export function compareJson(
  expected: unknown,
  actual: unknown,
  options: CompareOptions = {},
  prefix = "",
): Diff[] {
  const ctx: Ctx = {
    unorderedAll: options.unordered === true,
    unorderedPatterns: Array.isArray(options.unordered) ? options.unordered.map(parsePath) : [],
    prefix,
  };
  const out: Diff[] = [];
  walk(expected, actual, [], ctx, out);
  return out;
}
