// Owner WP: P4-01
import type { ReactNode } from "react";

/** Value a column sorts, searches or groups by. `null`/`undefined`/`""` count as empty. */
export type DataTableValue = string | number | boolean | null | undefined;

/**
 * One column of a {@link DataTable}. Replaces a legacy `<th>`/`<td>` pair plus its DataTables
 * `columnDefs` entry.
 */
export interface DataTableColumn<T> {
  /** Stable id: used in the persisted state, so never rename it once shipped. */
  id: string;
  /** Plain header text; also the label in the table options dialog and on mobile cards. */
  header: string;
  /**
   * Header text for assistive technology only (legacy columns without a visible header, FIX-008
   * A7): the `th` and the mobile card label render it visually hidden.
   */
  headerHidden?: boolean;
  /** Raw value of the cell. Default for display, sorting, searching and grouping. */
  accessor?: (row: T) => DataTableValue;
  /** Rendered cell. Default: the accessor value as text. */
  cell?: (row: T) => ReactNode;
  /** Hidden sort key (legacy `data-order` / `custom-sort` span). Default: the accessor. */
  sortValue?: (row: T) => DataTableValue;
  /** Text the global search matches. Default: the accessor. */
  searchValue?: (row: T) => DataTableValue;
  /**
   * Allows grouping by this column (legacy `allow-grouping`). The group label; default: the
   * accessor. Use a different value for a "shadow" group column (`data-shadow-rowgroup-column`).
   */
  groupValue?: (row: T) => DataTableValue;
  /** Grouping allowed (true when `groupValue` is given). */
  allowGrouping?: boolean;
  /** Default true. */
  sortable?: boolean;
  /** Default true. Legacy `searchable: false`. */
  searchable?: boolean;
  /** Can be hidden in the table options dialog. Default true. */
  hideable?: boolean;
  /** Hidden until the user shows it (legacy `visible: false`). */
  defaultHidden?: boolean;
  /**
   * Never rendered and not offered in the options dialog (legacy `d-none`, e.g. a disabled feature
   * flag). Its values are still searchable, like legacy hidden columns.
   */
  disabled?: boolean;
  /**
   * Mobile card role: 1 = card title, 2 = subtitle, 3+ = detail lines (in that order),
   * 0 = not shown on cards. Default: detail line after the numbered ones.
   */
  mobilePriority?: number;
  /** Text alignment of header and cells. */
  align?: "start" | "end" | "center";
  headerClassName?: string;
  cellClassName?: string | ((row: T) => string | undefined);
}

/** One entry of the row actions. */
export interface DataTableRowAction {
  label: string;
  icon?: ReactNode;
  /** Called when chosen. Ignored when `href` is set. */
  onSelect?: () => void;
  href?: string;
  destructive?: boolean;
  disabled?: boolean;
  /** Shown as an icon button next to the menu on desktop (legacy inline buttons). */
  inline?: boolean;
}

export interface DataTableSort {
  id: string;
  desc: boolean;
}
