// Owner WP: P5-05
/** Data the products list and the product barcode form pass from the server loaders to the client. */
import type { ResolvedConversion } from "@/components/grocy/product-amount-picker";
import type { FormatOptions } from "@/lib/format";

export interface NamedRef {
  readonly id: number;
  readonly name: string;
}

export interface QuantityUnitRef extends NamedRef {
  readonly name_plural: string | null;
}

/** Legacy `?filter=` values of the products list "Status" select. */
export type ProductStatusFilter = "all" | "only_in_stock" | "only_out_of_stock";

/** One row of the products list (legacy `products` view `$products`, names resolved). */
export interface ProductListRow {
  readonly id: number;
  readonly name: string;
  readonly active: number;
  readonly picture_file_name: string | null;
  readonly location_id: number | null;
  readonly location_name: string;
  readonly min_stock_amount: number;
  readonly qu_purchase_name: string;
  readonly qu_stock_name: string;
  readonly product_group_id: number | null;
  readonly product_group_name: string;
  readonly shopping_location_name: string;
}

export interface ProductsListFlags {
  /** `GROCY_FEATURE_FLAG_STOCK_LOCATION_TRACKING`: Location column. */
  readonly locationTracking: boolean;
  /** `GROCY_FEATURE_FLAG_STOCK_PRICE_TRACKING`: Default store column. */
  readonly priceTracking: boolean;
}

export interface ProductsListData {
  readonly products: readonly ProductListRow[];
  /** Active product groups, by name (the Product group filter). */
  readonly productGroups: readonly NamedRef[];
  readonly flags: ProductsListFlags;
  readonly formatOptions: FormatOptions;
}

/** The query parameters of `/products`. */
export interface ProductsListQuery {
  readonly includeDisabled: boolean;
  /** The Status select value; `null` = an unknown value (legacy: empty select, no filter). */
  readonly status: ProductStatusFilter | null;
  /** `?product-group=<id>`: preselected Product group filter. */
  readonly productGroupId: number | null;
}

/** A row of `product_barcodes` (`''` returned as `null`). */
export interface ProductBarcode {
  readonly id: number;
  readonly product_id: number | null;
  readonly barcode: string;
  readonly qu_id: number | null;
  readonly amount: number | null;
  readonly shopping_location_id: number | null;
  readonly note: string | null;
}

/** The product a barcode belongs to (legacy `?product=`). */
export interface BarcodeProductRef extends NamedRef {
  readonly qu_id_purchase: number | null;
}

export interface BarcodeFormData {
  /** `null` = create mode (`/productbarcodes/new`). */
  readonly barcode: ProductBarcode | null;
  readonly product: BarcodeProductRef | null;
  /** Active stores by name (the Store select). */
  readonly shoppingLocations: readonly NamedRef[];
  /** All quantity units by name. */
  readonly quantityUnits: readonly QuantityUnitRef[];
  /** `quantity_unit_conversions_resolved` rows of the product. */
  readonly conversions: readonly ResolvedConversion[];
  /** `GROCY_FEATURE_FLAG_STOCK_PRICE_TRACKING`: the Store select (else `shopping_location_id` 1). */
  readonly priceTracking: boolean;
}
