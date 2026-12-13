// Owner WP: P5-08
import type {
  QuantityUnitLike,
  ResolvedConversion,
} from "@/components/grocy/product-amount-picker";
import type { PickerProduct } from "@/components/grocy/product-picker";
import type { FormatOptions } from "@/lib/format";

import type { PriceType } from "./logic";

export interface NamedRow {
  readonly id: number;
  readonly name: string;
}

export interface LocationRow extends NamedRow {
  readonly is_freezer: number;
}

/** Feature flags the page reads (legacy `GROCY_FEATURE_FLAG_*`). */
export interface PurchaseFlags {
  readonly priceTracking: boolean;
  readonly locationTracking: boolean;
  readonly bestBeforeTracking: boolean;
  readonly freezing: boolean;
}

/** Query parameters of `/purchase` the page itself reads (the picker reads its own). */
export interface PurchaseQuery {
  readonly embedded: boolean;
  readonly flow: string | null;
  /** `flow=shoppinglistitemtostock`: amount in stock units. */
  readonly amount: number | null;
  /** `flow=shoppinglistitemtostock`: unit to select. */
  readonly quId: number | null;
  /** `flow=shoppinglistitemtostock`: shopping list item, deleted after the purchase. */
  readonly listItemId: number | null;
  /** Where to go after the shopping list flow booked its item. */
  readonly returnTo: string | null;
}

/** Port of `StockController::Purchase` (ADR-011: no userfields, no label printing). */
export interface PurchasePageData {
  readonly products: readonly PickerProduct[];
  readonly shoppingLocations: readonly NamedRow[];
  readonly locations: readonly LocationRow[];
  readonly quantityUnits: readonly QuantityUnitLike[];
  readonly conversions: readonly ResolvedConversion[];
  readonly flags: PurchaseFlags;
  readonly formatOptions: FormatOptions;
  readonly query: PurchaseQuery;
}

/** The purchase form values (legacy input names). */
export interface PurchaseValues {
  product_id: number | null;
  display_amount: number | null;
  qu_id: number | null;
  amount: number | null;
  purchased_date: string;
  best_before_date: string;
  price: number | null;
  price_type: PriceType;
  shopping_location_id: number | null;
  location_id: number | null;
  note: string;
}
