// Owner WP: P5-07
/** Shapes the stock overview pages pass from their server loaders to the client components. */

export interface NamedOption {
  readonly id: number;
  readonly name: string;
}

/** `/stocksettings`: the select options. */
export interface StockSettingsData {
  readonly locations: readonly NamedOption[];
  readonly productGroups: readonly NamedOption[];
  readonly quantityUnits: readonly NamedOption[];
}

/** A date cell: the shown date plus its relative time (legacy `timeago-contextual`). */
export interface DateCell {
  readonly date: string;
  readonly relative: string;
}

/** Status values of the legacy hidden status column (the Status filter values). */
export type StockStatus = "overdue" | "expired" | "duesoon" | "instockX" | "belowminstockamount";

/** Row tint (legacy `table-secondary`/`table-danger`/`table-warning`/`table-info`). */
export type StockRowTone = "muted" | "destructive" | "warning" | "info" | null;

/** One `/stockoverview` row (legacy view `uihelper_stock_current_overview`). */
export interface StockOverviewRow {
  readonly product_id: number;
  readonly product_name: string;
  readonly product_barcodes: string;
  readonly product_group_name: string;
  /** Sort value of the Amount column (aggregated amount for "no own stock" products). */
  readonly amount_sort: number;
  readonly amount: number;
  readonly amount_text: string;
  readonly opened_text: string;
  readonly no_own_stock: boolean;
  /** Sigma line of parent products (`null` when not aggregated). */
  readonly aggregated_text: string | null;
  readonly aggregated_opened_text: string | null;
  readonly on_shopping_list: boolean;
  readonly value: number;
  readonly value_text: string;
  readonly best_before_date: string;
  readonly next_due: DateCell;
  readonly location_names: readonly string[];
  readonly statuses: readonly StockStatus[];
  readonly tone: StockRowTone;
  readonly calories_per_unit_text: string;
  readonly calories_text: string;
  readonly calories: number;
  readonly last_purchased: DateCell;
  readonly last_price: number | null;
  /** "$1.00 per Pack" (price unit) and its tooltip (stock unit); `null` without a price. */
  readonly last_price_text: string | null;
  readonly last_price_title: string | null;
  readonly average_price: number | null;
  readonly average_price_text: string | null;
  readonly average_price_title: string | null;
  readonly min_stock_amount: number;
  readonly min_stock_amount_text: string;
  readonly product_description: string;
  readonly parent_product_id: number | null;
  readonly parent_product_name: string;
  readonly default_location_name: string;
  readonly default_store_name: string;
  /** Quick consume button: amount in stock units, label in consume units. */
  readonly quick_consume_amount: number;
  readonly quick_consume_label: string;
  readonly quick_consume_disabled: boolean;
  /** Consume-all amount (tare weight for tare-handled products, like legacy). */
  readonly consume_all_amount: number;
  readonly consume_all_disabled: boolean;
  readonly quick_open_amount: number;
  readonly quick_open_label: string;
  readonly quick_open_disabled: boolean;
  /** Stock unit name for the open toast (legacy `data-product-qu-name`). */
  readonly qu_stock_name: string;
  readonly qu_stock_name_plural: string;
  /** Menu entries disabled without stock (Consume: aggregated amount, Transfer: own amount). */
  readonly has_aggregated_stock: boolean;
  readonly has_own_stock: boolean;
}

export interface StockOverviewStatusCounts {
  readonly duesoon: number;
  readonly overdue: number;
  readonly expired: number;
  readonly belowminstockamount: number;
}

export interface StockOverviewFeatures {
  readonly dueDateTracking: boolean;
  readonly priceTracking: boolean;
  readonly locationTracking: boolean;
  readonly openedTracking: boolean;
  readonly shoppingList: boolean;
  readonly recipes: boolean;
}

export interface StockOverviewData {
  readonly rows: readonly StockOverviewRow[];
  /** "24 Products, $343.58 total value". */
  readonly summary: string;
  readonly counts: StockOverviewStatusCounts;
  readonly dueSoonDays: number;
  readonly locations: readonly NamedOption[];
  readonly productGroups: readonly NamedOption[];
  readonly showShoppingListIcon: boolean;
  readonly energyUnit: string;
  readonly features: StockOverviewFeatures;
}

/** One `/stockentries` row (legacy view `uihelper_stock_entries`). */
export interface StockEntryRow {
  readonly id: number;
  readonly stock_id: string;
  readonly product_id: number;
  readonly product_name: string;
  readonly amount: number;
  readonly amount_text: string;
  readonly opened: boolean;
  readonly best_before_date: string;
  readonly due: DateCell;
  readonly location_id: number | null;
  readonly location_name: string;
  readonly store_name: string;
  readonly price: number | null;
  readonly price_text: string;
  readonly price_title: string;
  readonly purchased_date: string;
  readonly purchased: DateCell;
  readonly row_created_timestamp: string;
  readonly timestamp: DateCell;
  readonly note: string;
  readonly tone: StockRowTone;
  readonly open_disabled: boolean;
  readonly qu_stock_name: string;
  readonly qu_stock_name_plural: string;
}

export interface StockEntriesData {
  readonly rows: readonly StockEntryRow[];
  readonly products: readonly NamedOption[];
  readonly locations: readonly NamedOption[];
  /** `?product=` (the product filter), `""` when absent. */
  readonly productId: string;
  readonly embedded: boolean;
  readonly features: StockOverviewFeatures;
}

/** `/stockentry/<id>`: the entry and the picker options. */
export interface StockEntryFormData {
  readonly entry: {
    readonly id: number;
    readonly product_id: number;
    readonly amount: number;
    readonly purchased_date: string;
    readonly best_before_date: string;
    readonly price: number | null;
    readonly shopping_location_id: number | null;
    readonly location_id: number | null;
    readonly note: string;
    readonly open: boolean;
  };
  readonly quStockName: string;
  readonly locations: readonly NamedOption[];
  readonly shoppingLocations: readonly NamedOption[];
  readonly today: string;
  /** Where saving or cancelling goes (`?returnto=`, default `/stockentries`). */
  readonly returnTo: string;
}

/** One table of `/locationcontentsheet`. */
export interface LocationSheet {
  readonly id: number;
  readonly name: string;
  readonly rows: readonly {
    readonly product_id: number;
    readonly product_name: string;
    readonly amount_text: string;
    readonly opened_text: string;
  }[];
}

export interface LocationContentSheetData {
  readonly locations: readonly LocationSheet[];
  readonly includeOutOfStock: boolean;
}
