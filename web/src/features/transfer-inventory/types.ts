// Owner WP: P5-10
/** Data the transfer and inventory pages get from the server (legacy controller view data). */
import type { FormatOptions } from "@/lib/format";

/** A `products_view` row as the product picker needs it. */
export interface BookingProduct {
  readonly id: number;
  readonly name: string;
  /** Comma-separated barcodes (`products_view.barcodes`). */
  readonly barcodes: string | null;
}

export interface BookingLocation {
  readonly id: number;
  readonly name: string;
  readonly is_freezer: number;
}

export interface NamedEntity {
  readonly id: number;
  readonly name: string;
}

/** Feature flags the pages read (legacy `GROCY_FEATURE_FLAG_*`). */
export interface BookingFlags {
  readonly locationTracking: boolean;
  readonly priceTracking: boolean;
  readonly bestBeforeTracking: boolean;
}

/** Port of the view data of `StockController::Transfer` (ADR-011: no userfields). */
export interface TransferPageData {
  readonly products: readonly BookingProduct[];
  readonly locations: readonly BookingLocation[];
  readonly formatOptions: FormatOptions;
  /** User setting `stock_default_transfer_amount`. */
  readonly defaultTransferAmount: number;
}

/** Port of the view data of `StockController::Inventory` (ADR-011: no userfields, no label type). */
export interface InventoryPageData {
  readonly products: readonly BookingProduct[];
  readonly locations: readonly BookingLocation[];
  readonly shoppingLocations: readonly NamedEntity[];
  readonly formatOptions: FormatOptions;
  readonly flags: BookingFlags;
  /** User setting `show_purchased_date_on_purchase`. */
  readonly showPurchasedDate: boolean;
}

/** Query parameters of `/transfer` (legacy `GetUriParam`). */
export interface TransferQuery {
  /** `locationId`: preselects the From location. */
  readonly locationId: number | null;
  /** `stockId`: preselects the stock entry (and its location). */
  readonly stockId: string | null;
}
