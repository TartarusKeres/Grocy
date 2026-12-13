// Owner WP: P5-12
import type { FormatOptions } from "@/lib/format";

/** A row of `shopping_lists_view` (list select, option text "name (item count)"). */
export interface ShoppingListRow {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly item_count: number;
}

/**
 * One row of the shopping list table: `uihelper_shopping_list` plus what the legacy Blade view
 * computes per row (amount in the item's unit, round-up, below-min-stock status).
 */
export interface ShoppingListItemView {
  readonly id: number;
  readonly product_id: number | null;
  readonly product_name: string | null;
  readonly note: string | null;
  /** The stored amount (stock unit). */
  readonly amount_stock: number;
  /** The amount shown: converted to `qu_id` (and rounded up with `shopping_list_round_up`). */
  readonly amount: number;
  readonly qu_id: number | null;
  readonly qu_name: string | null;
  readonly qu_name_plural: string | null;
  readonly done: number;
  readonly product_group_name: string | null;
  readonly last_price_unit: number | null;
  readonly last_price_total: number | null;
  readonly default_shopping_location_name: string | null;
  readonly product_barcodes: string | null;
  /** The product is in `GetMissingProducts` (legacy `table-info` row, `belowminstockamount`). */
  readonly below_min_stock: boolean;
}

export interface ShoppingListPageData {
  readonly lists: readonly ShoppingListRow[];
  /** The `?list=` id (default 1); may name no list (empty table, like legacy). */
  readonly selectedListId: number;
  readonly selectedList: ShoppingListRow | null;
  readonly items: readonly ShoppingListItemView[];
  /** Count of `GetMissingProducts` (status message). */
  readonly missingProductsCount: number;
  /** Sum of `last_price_total` of the list's rows (legacy `#total-value`). */
  readonly totalValue: number;
  readonly autoAddBelowMinStock: boolean;
  readonly formatOptions: FormatOptions;
}

/** A product of the item form's picker (`products_view`, active). */
export interface ItemFormProduct {
  readonly id: number;
  readonly name: string;
  readonly barcodes: string | null;
  readonly qu_id_stock: number | null;
  readonly qu_id_purchase: number | null;
}

export interface ItemFormConversion {
  readonly product_id: number | null;
  readonly from_qu_id: number | null;
  readonly to_qu_id: number | null;
  readonly to_qu_name: string | null;
  readonly to_qu_name_plural: string | null;
  readonly factor: number | null;
}

export interface ItemFormQuantityUnit {
  readonly id: number;
  readonly name: string;
  readonly name_plural: string | null;
}

/** The stored item being edited (`shopping_list` row). */
export interface ShoppingListItemRow {
  readonly id: number;
  readonly shopping_list_id: number;
  readonly product_id: number | null;
  readonly amount: number;
  readonly qu_id: number | null;
  readonly note: string | null;
}

/** Everything the item form needs (port of `ShoppingListItemEditForm`). */
export interface ItemFormData {
  readonly item: ShoppingListItemRow | null;
  readonly lists: readonly { readonly id: number; readonly name: string }[];
  readonly products: readonly ItemFormProduct[];
  readonly quantityUnits: readonly ItemFormQuantityUnit[];
  readonly conversions: readonly ItemFormConversion[];
}
