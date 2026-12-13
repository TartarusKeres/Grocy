"use client";
// Owner WP: P4-01
/**
 * Layout (column order, visibility, sort) and group column of one DataTable, persisted per user in
 * `datatables_state_<tableId>` / `datatables_rowGroup_<tableId>` (see state.ts).
 */
import { useCallback, useMemo } from "react";

import { useUserSettings } from "@/components/providers/user-settings";

import {
  parseLayout,
  parseRowGroup,
  reconcileLayout,
  rowGroupSettingKey,
  serializeLayout,
  serializeRowGroup,
  stateSettingKey,
  type DataTableLayout,
} from "./state";
import type { DataTableColumn, DataTableSort } from "./types";

export interface TableStateOptions<T> {
  tableId: string;
  /** Columns without `disabled` ones. */
  columns: readonly DataTableColumn<T>[];
  defaultSort: readonly DataTableSort[];
  defaultGroupBy: string | null;
}

export interface TableState {
  layout: DataTableLayout;
  groupBy: string | null;
  setLayout(next: DataTableLayout): void;
  setGroupBy(column: string | null): void;
  /** Deletes both settings (legacy "Reset"). */
  reset(): void;
}

export const isGroupable = <T>(column: DataTableColumn<T>): boolean =>
  column.allowGrouping ?? column.groupValue !== undefined;

export function useTableState<T>({
  tableId,
  columns,
  defaultSort,
  defaultGroupBy,
}: TableStateOptions<T>): TableState {
  const { settings, save, remove } = useUserSettings();
  const stateKey = stateSettingKey(tableId);
  const groupKey = rowGroupSettingKey(tableId);
  const rawLayout = settings[stateKey];
  const rawGroup = settings[groupKey];

  const ids = useMemo(() => columns.map((column) => column.id), [columns]);
  const sortableIds = useMemo(
    () => columns.filter((column) => column.sortable !== false).map((column) => column.id),
    [columns],
  );
  const groupableIds = useMemo(
    () => columns.filter((column) => isGroupable(column)).map((column) => column.id),
    [columns],
  );

  const defaults = useMemo<DataTableLayout>(
    () => ({
      order: ids,
      hidden: columns.filter((column) => column.defaultHidden).map((column) => column.id),
      sort: defaultSort.filter((entry) => sortableIds.includes(entry.id)),
    }),
    [columns, ids, defaultSort, sortableIds],
  );

  const layout = useMemo(
    () => reconcileLayout(parseLayout(rawLayout), defaults, ids, sortableIds),
    [rawLayout, defaults, ids, sortableIds],
  );

  const groupBy = useMemo(() => {
    const stored = parseRowGroup(rawGroup);
    const column = stored === undefined ? defaultGroupBy : stored;
    return column !== null && groupableIds.includes(column) ? column : null;
  }, [rawGroup, defaultGroupBy, groupableIds]);

  const setLayout = useCallback(
    (next: DataTableLayout) => {
      void save(stateKey, serializeLayout(next));
    },
    [save, stateKey],
  );
  const setGroupBy = useCallback(
    (column: string | null) => {
      void save(groupKey, serializeRowGroup(column));
    },
    [save, groupKey],
  );
  const reset = useCallback(() => {
    void remove(groupKey);
    void remove(stateKey);
  }, [remove, groupKey, stateKey]);

  return { layout, groupBy, setLayout, setGroupBy, reset };
}
