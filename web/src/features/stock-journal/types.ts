// Owner WP: P5-11
import type { FormatOptions, Timeago } from "@/lib/format";

export interface NamedOption {
  readonly id: number;
  readonly name: string;
}

/** One row of `#stock-journal-table` (`uihelper_stock_journal`), formatted on the server. */
export interface StockJournalRow {
  readonly id: number;
  readonly correlation_id: string | null;
  readonly undone: boolean;
  /** "Undone on <timestamp>" plus its relative time; null while not undone. */
  readonly undone_on: Timeago | null;
  readonly product_id: number;
  readonly product_name: string;
  readonly amount: number;
  /** Amount with the stock unit's singular/plural name, e.g. "2 Packs". */
  readonly amount_text: string;
  readonly row_created_timestamp: string;
  readonly time: Timeago;
  readonly transaction_type: string;
  readonly spoiled: boolean;
  readonly location_id: number | null;
  readonly location_name: string;
  readonly user_display_name: string;
  readonly note: string;
}

export interface StockJournalData {
  readonly rows: readonly StockJournalRow[];
  readonly products: readonly NamedOption[];
  readonly locations: readonly NamedOption[];
  readonly users: readonly NamedOption[];
  /** Server-side filters from the query string. */
  readonly months: string;
  readonly productId: string;
  readonly embedded: boolean;
  readonly features: {
    readonly locationTracking: boolean;
    readonly shoppingList: boolean;
    readonly recipes: boolean;
  };
}

/** One row of `#stock-journal-summary-table` (`uihelper_stock_journal_summary`). */
export interface JournalSummaryRow {
  readonly key: string;
  readonly product_id: number;
  readonly product_name: string;
  readonly transaction_type: string;
  readonly user_id: number;
  readonly user_display_name: string;
  readonly amount: number;
  readonly amount_text: string;
}

export interface JournalSummaryData {
  readonly rows: readonly JournalSummaryRow[];
  readonly products: readonly NamedOption[];
  readonly users: readonly NamedOption[];
  readonly embedded: boolean;
}

export type SpendingsGroupBy = "product" | "productgroup" | "store";

/** One row of `#metrics-table`. `name`/`group_name` null = "Ungrouped" (or no store). */
export interface SpendingsRow {
  readonly key: string;
  readonly name: string | null;
  readonly total: number;
  readonly group_name: string | null;
}

export interface SpendingsData {
  readonly rows: readonly SpendingsRow[];
  readonly groupBy: SpendingsGroupBy;
  readonly productGroups: readonly NamedOption[];
  /** The `product-group` query value (`""` = All). */
  readonly selectedGroup: string;
  /** Range shown in the date pickers (`YYYY-MM-DD`). */
  readonly startDate: string;
  readonly endDate: string;
  /** Today (server clock), for the date range presets. */
  readonly today: string;
  readonly formatOptions: FormatOptions;
}
