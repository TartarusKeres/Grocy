// Owner WP: ADD-001
import type { ResolvedConversion } from "@/components/grocy/product-amount-picker";
import type { PickerProduct } from "@/components/grocy/product-picker";
import type { FormatOptions } from "@/lib/format";

import type { ScanMode } from "./logic";

export interface ScanLocation {
  readonly id: number;
  readonly name: string;
  readonly is_freezer: number;
}

export interface ScanNamed {
  readonly id: number;
  readonly name: string;
}

/** Feature flags the page reads. */
export interface ScanFlags {
  readonly priceTracking: boolean;
  readonly locationTracking: boolean;
  readonly bestBeforeTracking: boolean;
  readonly freezing: boolean;
  readonly openedTracking: boolean;
  readonly cameraScanning: boolean;
}

/** The user settings the booking pages default from. */
export interface ScanDefaults {
  readonly purchaseAmount: number;
  readonly consumeAmount: number;
  readonly useQuickConsumeAmount: boolean;
  readonly transferAmount: number;
}

/** Data of `/scan` (the loaders of the four booking pages, combined). */
export interface ScanPageData {
  /** Bookable products (`products_view`: active, own stock), by name. */
  readonly products: readonly PickerProduct[];
  readonly locations: readonly ScanLocation[];
  readonly shoppingLocations: readonly ScanNamed[];
  readonly conversions: readonly ResolvedConversion[];
  readonly flags: ScanFlags;
  readonly defaults: ScanDefaults;
  /** Modes the user may use (permissions, Transfer needs location tracking). */
  readonly modes: readonly ScanMode[];
  /** STOCK_OPEN. */
  readonly mayOpen: boolean;
  readonly formatOptions: FormatOptions;
}
