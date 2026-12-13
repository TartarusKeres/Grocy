// Owner WP: P4-01
/**
 * Row grouping of the DataTable: port of the DataTables rowGroup extension as configured in
 * `grocy_datatables.js` (fixed ascending pre-order on the group column, a collapsible header row per
 * group, collapse state kept in memory only).
 */
import { compareValues, valueToText } from "./search";
import type { DataTableValue } from "./types";

export type DataTableItem<R> =
  | { kind: "group"; key: string; label: string; count: number; collapsed: boolean }
  | { kind: "row"; row: R };

/**
 * Builds the rendered item list. `rows` are already sorted by the user sort; with a group
 * accessor they are stable-sorted by group first, and a header item precedes each group.
 */
export function buildItems<R>(
  rows: readonly R[],
  groupOf: ((row: R) => DataTableValue) | null,
  collapsed: ReadonlySet<string>,
): DataTableItem<R>[] {
  if (!groupOf) return rows.map((row) => ({ kind: "row", row }));
  const keyed = rows.map((row) => ({ row, value: groupOf(row) }));
  keyed.sort((a, b) => compareValues(a.value, b.value));
  const items: DataTableItem<R>[] = [];
  let header: Extract<DataTableItem<R>, { kind: "group" }> | null = null;
  for (const { row, value } of keyed) {
    const key = valueToText(value);
    if (!header || header.key !== key) {
      header = { kind: "group", key, label: key, count: 0, collapsed: collapsed.has(key) };
      items.push(header);
    }
    header.count += 1;
    if (!header.collapsed) items.push({ kind: "row", row });
  }
  return items;
}
