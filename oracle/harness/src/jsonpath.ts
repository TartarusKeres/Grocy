/**
 * A small JSONPath subset, enough for captures, masks and `unordered` paths.
 *
 * Supported syntax:
 *   $                 the root
 *   .key  ['key']     a member (["key"] works too)
 *   [0]               an array index
 *   [*]  .*           every member or element
 *   ..key             `key` at any depth (recursive descent)
 */

export type PathKey = string | number;
export type ConcretePath = readonly PathKey[];

export type Segment =
  | { kind: "key"; key: string }
  | { kind: "index"; index: number }
  | { kind: "wildcard" }
  | { kind: "descendant"; key: string };

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$-]*/;

export function parsePath(expr: string): Segment[] {
  const src = expr.trim();
  if (!src.startsWith("$")) {
    throw new Error(`JSONPath must start with "$": ${expr}`);
  }
  const segments: Segment[] = [];
  let i = 1;
  while (i < src.length) {
    const rest = src.slice(i);
    if (rest.startsWith("..")) {
      const m = IDENT.exec(rest.slice(2));
      if (!m) throw new Error(`Expected a key after ".." in JSONPath: ${expr}`);
      segments.push({ kind: "descendant", key: m[0] });
      i += 2 + m[0].length;
    } else if (rest.startsWith(".*")) {
      segments.push({ kind: "wildcard" });
      i += 2;
    } else if (rest.startsWith(".")) {
      const m = IDENT.exec(rest.slice(1));
      if (!m) throw new Error(`Expected a key after "." in JSONPath: ${expr}`);
      segments.push({ kind: "key", key: m[0] });
      i += 1 + m[0].length;
    } else if (rest.startsWith("[")) {
      const close = findBracketEnd(rest);
      if (close < 0) throw new Error(`Unclosed "[" in JSONPath: ${expr}`);
      const inner = rest.slice(1, close).trim();
      if (inner === "*") {
        segments.push({ kind: "wildcard" });
      } else if (/^\d+$/.test(inner)) {
        segments.push({ kind: "index", index: Number(inner) });
      } else if (/^'.*'$|^".*"$/s.test(inner)) {
        segments.push({ kind: "key", key: inner.slice(1, -1) });
      } else {
        throw new Error(`Unsupported bracket expression "[${inner}]" in JSONPath: ${expr}`);
      }
      i += close + 1;
    } else {
      throw new Error(`Unexpected "${rest[0]}" at position ${i} in JSONPath: ${expr}`);
    }
  }
  return segments;
}

function findBracketEnd(s: string): number {
  const quote = s[1] === "'" || s[1] === '"' ? s[1] : null;
  if (quote) {
    const end = s.indexOf(quote, 2);
    return end < 0 ? -1 : s.indexOf("]", end);
  }
  return s.indexOf("]");
}

/** Formats a concrete path as JSONPath: `$.a[0]['b c']`. */
export function formatPath(path: ConcretePath): string {
  let out = "$";
  for (const key of path) {
    if (typeof key === "number") out += `[${key}]`;
    else if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) out += `.${key}`;
    else out += `['${key}']`;
  }
  return out;
}

function isContainer(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === "object" && value !== null;
}

function children(value: unknown): Array<[PathKey, unknown]> {
  if (Array.isArray(value)) return value.map((v, i) => [i, v]);
  if (isContainer(value)) return Object.entries(value);
  return [];
}

/** Every node that the expression selects, with its concrete path. */
export function query(root: unknown, expr: string): Array<{ path: PathKey[]; value: unknown }> {
  const segments = parsePath(expr);
  let current: Array<{ path: PathKey[]; value: unknown }> = [{ path: [], value: root }];
  for (const seg of segments) {
    const next: Array<{ path: PathKey[]; value: unknown }> = [];
    for (const node of current) {
      switch (seg.kind) {
        case "key":
          if (isContainer(node.value) && !Array.isArray(node.value) && seg.key in node.value) {
            next.push({ path: [...node.path, seg.key], value: node.value[seg.key] });
          }
          break;
        case "index":
          if (Array.isArray(node.value) && seg.index < node.value.length) {
            next.push({ path: [...node.path, seg.index], value: node.value[seg.index] });
          }
          break;
        case "wildcard":
          for (const [k, v] of children(node.value))
            next.push({ path: [...node.path, k], value: v });
          break;
        case "descendant":
          collectDescendants(node.value, node.path, seg.key, next);
          break;
      }
    }
    current = next;
  }
  return current;
}

function collectDescendants(
  value: unknown,
  path: PathKey[],
  key: string,
  out: Array<{ path: PathKey[]; value: unknown }>,
): void {
  for (const [k, v] of children(value)) {
    if (k === key && !Array.isArray(value)) out.push({ path: [...path, k], value: v });
    collectDescendants(v, [...path, k], key, out);
  }
}

/** The first value the expression selects, or `undefined`. */
export function getOne(root: unknown, expr: string): unknown {
  return query(root, expr)[0]?.value;
}

/** Whether a concrete path is selected by a pattern (without needing the document). */
export function matchesPath(path: ConcretePath, pattern: string | Segment[]): boolean {
  const segments = typeof pattern === "string" ? parsePath(pattern) : pattern;
  return matchFrom(path, 0, segments, 0);
}

function matchFrom(path: ConcretePath, pi: number, segs: Segment[], si: number): boolean {
  if (si === segs.length) return pi === path.length;
  if (pi >= path.length) return false;
  const seg = segs[si]!;
  const key = path[pi]!;
  switch (seg.kind) {
    case "key":
      return typeof key === "string" && key === seg.key && matchFrom(path, pi + 1, segs, si + 1);
    case "index":
      return key === seg.index && matchFrom(path, pi + 1, segs, si + 1);
    case "wildcard":
      return matchFrom(path, pi + 1, segs, si + 1);
    case "descendant":
      for (let j = pi; j < path.length; j++) {
        if (
          path[j] === seg.key &&
          typeof path[j] === "string" &&
          matchFrom(path, j + 1, segs, si + 1)
        ) {
          return true;
        }
      }
      return false;
  }
}
