"use client";
// Owner WP: P4-01
/**
 * DataTable: the one table component of the app, replacing DataTables.net and
 * `grocy_datatables.js` (TanStack Table for the column model and sorting).
 *
 * Legacy behaviour kept: no paging, global "smart" search (accent-neutral, every term must match,
 * hidden columns searchable), click/shift-click sorting without an unsorted state, column
 * visibility/order and sort persisted per user, optional row grouping with a fixed ascending
 * group order and collapsible groups, "Table options" button in the first header cell.
 * New: card list below `md`, sticky header, loading/empty states, virtualization for long lists.
 */
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  EyeIcon,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/components/ui/use-mobile";

import { RowActions } from "./row-actions";
import { buildItems, type DataTableItem } from "./rows";
import {
  compareValues,
  matchesSearch,
  normaliseSearchText,
  parseSearchTerms,
  valueToText,
} from "./search";
import { TableOptionsDialog, type TableOptionsColumn } from "./table-options-dialog";
import type { DataTableColumn, DataTableRowAction, DataTableSort, DataTableValue } from "./types";
import { isGroupable, useTableState } from "./use-table-state";

export interface DataTableProps<T> {
  /** Persisted-state key (legacy table element id, e.g. `products-table`). */
  tableId: string;
  data: readonly T[];
  columns: readonly DataTableColumn<T>[];
  /** Stable row id. Default: the index. */
  getRowId?: (row: T, index: number) => string;
  /** Accessible table name (e.g. the page title). */
  label: string;
  /** Global search text (the page's search field). */
  search?: string;
  /** Initial sort (legacy `order`). */
  defaultSort?: readonly DataTableSort[];
  /** Initial group column; grouping is only offered when at least one column is groupable. */
  defaultGroupBy?: string | null;
  /** Row actions (menu and inline buttons). */
  rowActions?: (row: T) => readonly DataTableRowAction[];
  /** Accessible row name for the actions menu. Default: the first visible column's text. */
  rowLabel?: (row: T) => string;
  /** Status classes, e.g. `bg-destructive/10` for expired rows (ui-guidelines: status colours). */
  rowClassName?: (row: T) => string | undefined;
  /** Shows skeleton rows. */
  loading?: boolean;
  /** Shown when `data` is empty. Default: "No data available in table". */
  emptyState?: ReactNode;
  /** Shown when the search hides every row. Default: "No matching records found". */
  noMatchState?: ReactNode;
  /** Windowed rendering: `"auto"` (default) turns it on above 200 rendered items. */
  virtualize?: boolean | "auto";
  /** Max height of the scroll area (sticky header, virtualization). `null` = grow with the page. */
  maxHeight?: string | null;
  /** Card list below `md` (default true). */
  mobileCards?: boolean;
  className?: string;
}

const AUTO_VIRTUALIZE_THRESHOLD = 200;
const DEFAULT_MAX_HEIGHT = "calc(100dvh - 12rem)";
/** Stable default: a fresh `[]` per render changed the layout on every render (render loop). */
const NO_SORT: readonly DataTableSort[] = [];
const ROW_HEIGHT_ESTIMATE = 41;
const CARD_HEIGHT_ESTIMATE = 112;

const alignClass = (align: DataTableColumn<unknown>["align"]) =>
  align === "end" ? "text-right" : align === "center" ? "text-center" : "text-left";

function defaultCell<T>(column: DataTableColumn<T>, row: T): ReactNode {
  return column.cell ? column.cell(row) : valueToText(column.accessor?.(row));
}

function cellClass<T>(column: DataTableColumn<T>, row: T): string | undefined {
  return typeof column.cellClassName === "function"
    ? column.cellClassName(row)
    : column.cellClassName;
}

export function DataTable<T>({
  tableId,
  data,
  columns,
  getRowId,
  label,
  search = "",
  defaultSort = NO_SORT,
  defaultGroupBy = null,
  rowActions,
  rowLabel,
  rowClassName,
  loading = false,
  emptyState,
  noMatchState,
  virtualize = "auto",
  maxHeight = DEFAULT_MAX_HEIGHT,
  mobileCards = true,
  className,
}: DataTableProps<T>) {
  const isMobile = useIsMobile();
  const cardMode = mobileCards && isMobile;

  const activeColumns = useMemo(() => columns.filter((column) => !column.disabled), [columns]);
  const columnsById = useMemo(
    () => new Map(activeColumns.map((column) => [column.id, column])),
    [activeColumns],
  );
  const { layout, groupBy, setLayout, setGroupBy, reset } = useTableState({
    tableId,
    columns: activeColumns,
    defaultSort,
    defaultGroupBy,
  });

  // Search: one normalised haystack per row over every searchable column (hidden ones too).
  const haystacks = useMemo(() => {
    const searchable = columns.filter((column) => column.searchable !== false);
    return data.map((row) =>
      normaliseSearchText(
        searchable
          .map((column) => valueToText((column.searchValue ?? column.accessor)?.(row)))
          .join("\u0001"),
      ),
    );
  }, [data, columns]);
  const terms = useMemo(() => parseSearchTerms(search), [search]);
  const filtered = useMemo(
    () =>
      terms.length === 0
        ? data
        : data.filter((_, index) => matchesSearch(haystacks[index]!, terms)),
    [data, haystacks, terms],
  );

  const columnDefs = useMemo<ColumnDef<T, DataTableValue>[]>(
    () =>
      activeColumns.map((column) => ({
        id: column.id,
        accessorFn: (row: T) => (column.sortValue ?? column.accessor)?.(row),
        enableSorting: column.sortable !== false,
        enableHiding: column.hideable !== false,
        sortingFn: (a: Row<T>, b: Row<T>, id: string) =>
          compareValues(a.getValue<DataTableValue>(id), b.getValue<DataTableValue>(id)),
        sortUndefined: false,
      })),
    [activeColumns],
  );

  const sorting = layout.sort as SortingState;
  const onSortingChange = useCallback(
    (updater: Updater<SortingState>) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      setLayout({ ...layout, sort: next.map(({ id, desc }) => ({ id, desc })) });
    },
    [layout, setLayout, sorting],
  );

  // TanStack Table is not React Compiler compatible; the compiler skips this component.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable<T>({
    data: filtered as T[],
    columns: columnDefs,
    getRowId: getRowId ? (row, index) => getRowId(row, index) : undefined,
    state: {
      sorting,
      columnOrder: layout.order,
      columnVisibility: Object.fromEntries(layout.hidden.map((id) => [id, false])),
    },
    onSortingChange,
    enableSortingRemoval: false,
    sortDescFirst: false,
    isMultiSortEvent: (event) => (event as MouseEvent).shiftKey,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const visibleColumns = table
    .getVisibleLeafColumns()
    .map((column) => columnsById.get(column.id))
    .filter((column): column is DataTableColumn<T> => column !== undefined);

  // Grouping.
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const groupColumn = groupBy ? columnsById.get(groupBy) : undefined;
  const sortedRows = table.getRowModel().rows;
  const items = useMemo(() => {
    const groupOf = groupColumn
      ? (row: Row<T>) => (groupColumn.groupValue ?? groupColumn.accessor)?.(row.original)
      : null;
    return buildItems(sortedRows, groupOf, collapsed);
  }, [sortedRows, groupColumn, collapsed]);
  const toggleGroup = (key: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // Options dialog.
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionColumns: TableOptionsColumn[] = layout.order
    .map((id) => columnsById.get(id))
    .filter((column): column is DataTableColumn<T> => column !== undefined)
    .map((column) => ({
      id: column.id,
      header: column.header,
      hideable: column.hideable !== false,
      groupable: isGroupable(column),
    }));
  const grouping = activeColumns.some((column) => isGroupable(column));
  const toggleColumn = (id: string, visible: boolean) =>
    setLayout({
      ...layout,
      hidden: visible
        ? layout.hidden.filter((hiddenId) => hiddenId !== id)
        : [...layout.hidden, id],
    });
  const moveColumn = (id: string, direction: -1 | 1) => {
    const order = [...layout.order];
    const from = order.indexOf(id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to]!, order[from]!];
    setLayout({ ...layout, order });
  };

  // Virtualization.
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualOn =
    virtualize === "auto" ? items.length > AUTO_VIRTUALIZE_THRESHOLD : virtualize === true;
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    // Fixed estimates, no per-row measuring: rows flow normally between two spacer rows, so an
    // estimate that is off only skews the scrollbar, never the layout.
    estimateSize: () => (cardMode ? CARD_HEIGHT_ESTIMATE : ROW_HEIGHT_ESTIMATE),
    overscan: 12,
    enabled: virtualOn,
  });
  const virtualItems = virtualOn ? virtualizer.getVirtualItems() : null;
  const rendered = virtualItems
    ? virtualItems.map((virtual) => ({ item: items[virtual.index]!, index: virtual.index }))
    : items.map((item, index) => ({ item, index }));
  const paddingTop = virtualItems?.[0]?.start ?? 0;
  const paddingBottom = virtualItems?.length
    ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1]!.end
    : 0;

  const labelOf = (row: T) =>
    rowLabel?.(row) ?? (valueToText(visibleColumns[0]?.accessor?.(row)) || "row");
  // The first column hosts the options button and the row actions, like legacy.
  const colSpan = visibleColumns.length + 1;

  const optionsButton = (
    <Button
      type="button"
      variant="ghost"
      size={cardMode ? "icon-lg" : "icon-sm"}
      aria-label="Table options"
      title="Table options"
      onClick={() => setOptionsOpen(true)}
    >
      <EyeIcon />
    </Button>
  );

  const message = (text: ReactNode) => (
    <div className="px-3 py-6 text-center text-sm text-muted-foreground">{text}</div>
  );
  const stateMessage = loading
    ? null
    : data.length === 0
      ? (emptyState ?? "No data available in table")
      : filtered.length === 0
        ? (noMatchState ?? "No matching records found")
        : null;

  const scrollStyle: CSSProperties = maxHeight ? { maxHeight } : {};

  const groupHeader = (item: Extract<DataTableItem<Row<T>>, { kind: "group" }>) => (
    <button
      type="button"
      className="flex w-full items-center gap-1 rounded-md px-2 py-1 text-left font-semibold hover:bg-muted"
      aria-expanded={!item.collapsed}
      onClick={() => toggleGroup(item.key)}
    >
      {item.collapsed ? (
        <ChevronRightIcon className="size-4" />
      ) : (
        <ChevronDownIcon className="size-4" />
      )}
      <span>{item.label}</span>
      <span className="ml-1 text-xs font-normal text-muted-foreground">({item.count})</span>
    </button>
  );

  const dialog = (
    <TableOptionsDialog
      open={optionsOpen}
      onOpenChange={setOptionsOpen}
      columns={optionColumns}
      hidden={layout.hidden}
      grouping={grouping}
      groupBy={groupBy}
      onToggleColumn={toggleColumn}
      onMoveColumn={moveColumn}
      onGroupByChange={setGroupBy}
      onReset={() => {
        reset();
        setCollapsed(new Set());
      }}
    />
  );

  if (cardMode) {
    const cardColumns = visibleColumns.filter((column) => column.mobilePriority !== 0);
    const ranked = [...cardColumns].sort(
      (a, b) => (a.mobilePriority ?? Infinity) - (b.mobilePriority ?? Infinity),
    );
    const title = ranked.find((column) => column.mobilePriority === 1) ?? ranked[0];
    const subtitle = ranked.find((column) => column.mobilePriority === 2);
    const details = ranked.filter((column) => column !== title && column !== subtitle);
    return (
      <div className={cn("grid gap-2", className)} data-slot="data-table" data-mode="cards">
        <div className="flex justify-end">{optionsButton}</div>
        <div ref={scrollRef} className="overflow-y-auto" style={scrollStyle}>
          <ul aria-label={label} aria-busy={loading || undefined} className="grid gap-2">
            {paddingTop > 0 ? <li aria-hidden style={{ height: paddingTop }} /> : null}
            {loading
              ? Array.from({ length: 4 }, (_, index) => (
                  <li key={index}>
                    <Skeleton className="h-24 w-full" />
                  </li>
                ))
              : rendered.map(({ item, index }) =>
                  item.kind === "group" ? (
                    <li key={`g:${item.key}`} data-index={index}>
                      {groupHeader(item)}
                    </li>
                  ) : (
                    <li
                      key={item.row.id}
                      data-index={index}

                      className={cn(
                        "flex gap-2 rounded-lg border bg-card p-3",
                        rowClassName?.(item.row.original),
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        {title ? (
                          <div className="font-medium">{defaultCell(title, item.row.original)}</div>
                        ) : null}
                        {subtitle ? (
                          <div className="text-sm text-muted-foreground">
                            {defaultCell(subtitle, item.row.original)}
                          </div>
                        ) : null}
                        {details.length > 0 ? (
                          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                            {details.map((column) => (
                              <div key={column.id} className="contents">
                                <dt
                                  className={cn(
                                    "text-muted-foreground",
                                    column.headerHidden && "sr-only",
                                  )}
                                >
                                  {column.header}
                                </dt>
                                <dd className={cellClass(column, item.row.original)}>
                                  {defaultCell(column, item.row.original)}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        ) : null}
                      </div>
                      {rowActions ? (
                        <RowActions
                          compact
                          actions={rowActions(item.row.original)}
                          rowLabel={labelOf(item.row.original)}
                        />
                      ) : null}
                    </li>
                  ),
                )}
            {paddingBottom > 0 ? <li aria-hidden style={{ height: paddingBottom }} /> : null}
          </ul>
          {stateMessage !== null ? message(stateMessage) : null}
        </div>
        {dialog}
      </div>
    );
  }

  return (
    <div className={cn("grid", className)} data-slot="data-table" data-mode="table">
      <div
        ref={scrollRef}
        className="relative w-full overflow-auto rounded-md border"
        style={scrollStyle}
        data-slot="data-table-scroll"
      >
        <table
          className="w-full caption-bottom text-sm"
          aria-label={label}
          aria-busy={loading || undefined}
        >
          <thead className="sticky top-0 z-10 bg-background shadow-[inset_0_-1px_0_var(--border)]">
            <tr>
              <th scope="col" className="w-px px-2 py-1 text-left whitespace-nowrap">
                {optionsButton}
              </th>
              {visibleColumns.map((column) => {
                const tanstackColumn = table.getColumn(column.id)!;
                const sorted = tanstackColumn.getIsSorted();
                const sortable = tanstackColumn.getCanSort();
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined
                    }
                    className={cn(
                      "h-10 px-2 font-medium whitespace-nowrap text-foreground",
                      alignClass(column.align),
                      column.headerClassName,
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        className={cn(
                          "inline-flex items-center gap-1 rounded-sm hover:text-foreground",
                          column.align === "end" && "flex-row-reverse",
                        )}
                        onClick={tanstackColumn.getToggleSortingHandler()}
                      >
                        {column.header}
                        {sorted === "asc" ? (
                          <ArrowUpIcon className="size-3.5" aria-hidden />
                        ) : sorted === "desc" ? (
                          <ArrowDownIcon className="size-3.5" aria-hidden />
                        ) : (
                          <ArrowUpDownIcon
                            className="size-3.5 text-muted-foreground/60"
                            aria-hidden
                          />
                        )}
                      </button>
                    ) : column.headerHidden ? (
                      <span className="sr-only">{column.header}</span>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {paddingTop > 0 ? (
              <tr aria-hidden>
                <td colSpan={colSpan} style={{ height: paddingTop, padding: 0 }} />
              </tr>
            ) : null}
            {loading
              ? Array.from({ length: 5 }, (_, index) => (
                  <tr key={index} className="border-b">
                    <td colSpan={colSpan} className="p-2">
                      <Skeleton className="h-6 w-full" />
                    </td>
                  </tr>
                ))
              : rendered.map(({ item, index }) =>
                  item.kind === "group" ? (
                    <tr
                      key={`g:${item.key}`}
                      data-index={index}

                      className="border-b bg-muted/50"
                    >
                      <td colSpan={colSpan} className="p-1">
                        {groupHeader(item)}
                      </td>
                    </tr>
                  ) : (
                    <tr
                      key={item.row.id}
                      data-index={index}

                      className={cn(
                        "border-b transition-colors hover:bg-muted/50",
                        rowClassName?.(item.row.original),
                      )}
                    >
                      <td className="w-px px-2 py-1 whitespace-nowrap">
                        {rowActions ? (
                          <RowActions
                            actions={rowActions(item.row.original)}
                            rowLabel={labelOf(item.row.original)}
                          />
                        ) : null}
                      </td>
                      {visibleColumns.map((column) => (
                        <td
                          key={column.id}
                          className={cn(
                            "px-2 py-2 align-middle",
                            alignClass(column.align),
                            cellClass(column, item.row.original),
                          )}
                        >
                          {defaultCell(column, item.row.original)}
                        </td>
                      ))}
                    </tr>
                  ),
                )}
            {paddingBottom > 0 ? (
              <tr aria-hidden>
                <td colSpan={colSpan} style={{ height: paddingBottom, padding: 0 }} />
              </tr>
            ) : null}
          </tbody>
        </table>
        {stateMessage !== null ? message(stateMessage) : null}
      </div>
      {dialog}
    </div>
  );
}
