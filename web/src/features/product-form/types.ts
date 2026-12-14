// Owner WP: P5-06
/** Data the product form page passes from the server loader to the client form. */
import type { FormatOptions } from "@/lib/format";

/** The legacy `products` columns the form edits (`''` already returned as `null`). */
export interface ProductRow {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly product_group_id: number | null;
  readonly active: number;
  readonly location_id: number | null;
  readonly shopping_location_id: number | null;
  readonly qu_id_purchase: number | null;
  readonly qu_id_stock: number | null;
  readonly qu_id_consume: number | null;
  readonly qu_id_price: number | null;
  readonly min_stock_amount: number;
  readonly default_best_before_days: number;
  readonly default_best_before_days_after_open: number;
  readonly default_best_before_days_after_freezing: number;
  readonly default_best_before_days_after_thawing: number;
  readonly enable_tare_weight_handling: number;
  readonly tare_weight: number;
  readonly not_check_stock_fulfillment_for_recipes: number;
  readonly parent_product_id: number | null;
  readonly calories: number | null;
  readonly cumulate_min_stock_amount_of_sub_products: number;
  readonly due_type: number;
  readonly quick_consume_amount: number;
  readonly quick_open_amount: number;
  readonly hide_on_stock_overview: number;
  readonly should_not_be_frozen: number;
  readonly treat_opened_as_out_of_stock: number;
  readonly no_own_stock: number;
  /** Stored name in `productpictures` (P2-18), `null` without a picture. */
  readonly picture_file_name: string | null;
  readonly default_consume_location_id: number | null;
  readonly move_on_open: number;
  readonly disable_open: number;
  readonly default_purchase_price_type: number;
}

export interface NamedRow {
  readonly id: number;
  readonly name: string;
}

export interface QuantityUnitRef extends NamedRow {
  readonly name_plural: string | null;
}

/** A possible parent product (legacy `products_view` rows without parent, active). */
export interface ParentProductOption extends NamedRow {
  readonly cumulate_min_stock_amount_of_sub_products: number;
}

export interface ProductBarcodeRow {
  readonly id: number;
  readonly product_id: number | null;
  readonly barcode: string;
  readonly qu_id: number | null;
  readonly amount: number | null;
  readonly shopping_location_id: number | null;
  readonly last_price: number | null;
  readonly note: string | null;
}

export interface ProductQuConversionRow {
  readonly id: number;
  readonly product_id: number | null;
  readonly from_qu_id: number;
  readonly to_qu_id: number;
  readonly factor: number;
}

/** The `product_presets_*` user settings applied in create mode. */
export interface ProductPresets {
  readonly location_id: number;
  readonly product_group_id: number;
  readonly qu_id: number;
  readonly default_due_days: number;
  readonly treat_opened_as_out_of_stock: boolean;
}

/** The feature flags the form reads (legacy `GROCY_FEATURE_FLAG_*`). */
export interface ProductFormFlags {
  readonly stock: boolean;
  readonly locationTracking: boolean;
  readonly priceTracking: boolean;
  readonly bestBeforeTracking: boolean;
  readonly openedTracking: boolean;
  readonly freezing: boolean;
  readonly recipes: boolean;
}

export interface ProductFormData {
  /** `null` = create mode (`/product/new`). */
  readonly product: ProductRow | null;
  readonly locations: readonly NamedRow[];
  readonly shoppingLocations: readonly NamedRow[];
  readonly productGroups: readonly NamedRow[];
  /** Active units (legacy `quantityunitsAll`): names in the barcode and conversion tables. */
  readonly quantityUnits: readonly QuantityUnitRef[];
  /** Units offered in the four unit selects (legacy `quantityunitsReferenced`). */
  readonly selectableQuantityUnits: readonly QuantityUnitRef[];
  readonly parentProducts: readonly ParentProductOption[];
  /** Legacy `isSubProductOfOthers`: the parent picker is disabled. */
  readonly isParentOfOthers: boolean;
  readonly barcodes: readonly ProductBarcodeRow[];
  readonly conversions: readonly ProductQuConversionRow[];
  readonly presets: ProductPresets;
  readonly flags: ProductFormFlags;
  readonly formatOptions: FormatOptions;
}

/** The query parameters the form reads (legacy `GetUriParam`). */
export interface ProductFormQuery {
  readonly flow: string | null;
  /** `flow=InplaceNewProductWithName`: prefilled name. */
  readonly name: string | null;
  readonly returnto: string | null;
  readonly closeAfterCreation: boolean;
}
