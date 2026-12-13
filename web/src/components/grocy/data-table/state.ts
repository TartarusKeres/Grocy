// Owner WP: P4-01
/**
 * Persisted per-user table state (replaces the DataTables `stateSave` JSON and the separate
 * row-group setting of `grocy_datatables.js`).
 *
 * New format, versioned:
 * - `datatables_state_<tableId>` = `{"v":1,"order":[ids],"hidden":[ids],"sort":[{"id","desc"}]}`
 * - `datatables_rowGroup_<tableId>` = `{"v":1,"column":"<id>"|null}`
 *
 * Legacy values (DataTables state objects with column indexes, `{"enable":…,"dataSrc":…}`) and
 * anything unparsable are ignored: the table starts from its defaults and the next change
 * overwrites them.
 */
import type { DataTableSort } from "./types";

export const STATE_VERSION = 1;

export interface DataTableLayout {
  /** Column ids in display order (only ids known to the table are kept). */
  order: string[];
  /** Hidden column ids. */
  hidden: string[];
  sort: DataTableSort[];
}

export function stateSettingKey(tableId: string): string {
  return `datatables_state_${tableId}`;
}

export function rowGroupSettingKey(tableId: string): string {
  return `datatables_rowGroup_${tableId}`;
}

function parseJsonObject(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== "string" || raw === "") return null;
  try {
    const value: unknown = JSON.parse(raw);
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** Parses a stored layout; `null` for legacy, foreign or broken values. */
export function parseLayout(raw: unknown): DataTableLayout | null {
  const value = parseJsonObject(raw);
  if (!value || value.v !== STATE_VERSION) return null;
  const { order, hidden, sort } = value;
  if (!isStringArray(order) || !isStringArray(hidden) || !Array.isArray(sort)) return null;
  const parsedSort: DataTableSort[] = [];
  for (const entry of sort) {
    if (
      entry === null ||
      typeof entry !== "object" ||
      typeof (entry as DataTableSort).id !== "string" ||
      typeof (entry as DataTableSort).desc !== "boolean"
    ) {
      return null;
    }
    parsedSort.push({ id: (entry as DataTableSort).id, desc: (entry as DataTableSort).desc });
  }
  return { order, hidden, sort: parsedSort };
}

export function serializeLayout(layout: DataTableLayout): string {
  return JSON.stringify({
    v: STATE_VERSION,
    order: layout.order,
    hidden: layout.hidden,
    sort: layout.sort,
  });
}

/** Parses a stored group column: `undefined` = nothing valid stored, `null` = "None". */
export function parseRowGroup(raw: unknown): string | null | undefined {
  const value = parseJsonObject(raw);
  if (!value || value.v !== STATE_VERSION) return undefined;
  if (value.column === null) return null;
  return typeof value.column === "string" ? value.column : undefined;
}

export function serializeRowGroup(column: string | null): string {
  return JSON.stringify({ v: STATE_VERSION, column });
}

/**
 * Reconciles a stored layout with the current columns: unknown ids are dropped, new columns are
 * inserted at their default position, unknown sort ids are dropped.
 */
export function reconcileLayout(
  stored: DataTableLayout | null,
  defaults: DataTableLayout,
  knownIds: readonly string[],
  sortableIds: readonly string[],
): DataTableLayout {
  if (!stored) return defaults;
  const known = new Set(knownIds);
  const order = stored.order.filter((id, index, all) => known.has(id) && all.indexOf(id) === index);
  const hidden = stored.hidden.filter((id) => known.has(id));
  for (const id of defaults.order) {
    if (order.includes(id)) continue;
    // A column added since the layout was stored starts with its default visibility.
    if (defaults.hidden.includes(id) && !hidden.includes(id)) hidden.push(id);
    // Insert after the column that precedes it in the default order (or at the start).
    const defaultIndex = defaults.order.indexOf(id);
    const previous = defaults.order
      .slice(0, defaultIndex)
      .reverse()
      .find((candidate) => order.includes(candidate));
    order.splice(previous === undefined ? 0 : order.indexOf(previous) + 1, 0, id);
  }
  const sortable = new Set(sortableIds);
  return {
    order,
    hidden,
    sort: stored.sort.filter((entry) => sortable.has(entry.id)),
  };
}

export function layoutsEqual(a: DataTableLayout, b: DataTableLayout): boolean {
  return serializeLayout(a) === serializeLayout(b);
}
