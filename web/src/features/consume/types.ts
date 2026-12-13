// Owner WP: P5-09
/** Data of the consume page (port of `StockController::Consume`, ADR-011: no userfields). */
import type { PickerProduct } from "@/components/grocy/product-picker";
import type { FormatOptions } from "@/lib/format";

export interface NamedOption {
  readonly id: number;
  readonly name: string;
}

export interface ConsumePageData {
  /** Active products with stock (`amount_aggregated > 0`), by name; barcodes for scanning. */
  readonly products: readonly PickerProduct[];
  /** Normal recipes (no meal-plan day/shadow recipes), by name, case-insensitive. */
  readonly recipes: readonly NamedOption[];
  readonly formatOptions: FormatOptions;
}

/** Query parameters the page understands (`?product=` is handled by the product picker). */
export interface ConsumeQuery {
  readonly embedded: boolean;
  /** Preselected location (legacy `locationId`, from the stock entries menu). */
  readonly locationId: number | null;
  /** Preselected stock entry (legacy `stockId`). */
  readonly stockId: string | null;
}

/** Form values; field names follow the legacy inputs. */
export interface ConsumeFormValues {
  product_id: number | null;
  display_amount: number | null;
  qu_id: number | null;
  /** Amount in the stock unit (legacy hidden `#amount`), kept in step by the amount picker. */
  amount: number | null;
  location_id: number | null;
  consume_exact_amount: boolean;
  spoiled: boolean;
  use_specific_stock_entry: boolean;
  specific_stock_entry: string | null;
  recipe_id: number | null;
}

/** A row of `GET stock/products/{id}/locations`. */
export interface StockLocationRow {
  readonly location_id: number;
  readonly location_name: string;
  readonly amount: number;
}

/** The columns of a `GET stock/products/{id}/entries` row the page uses. */
export interface StockEntryRow {
  readonly id: number;
  readonly product_id: number;
  readonly location_id: number | null;
  readonly stock_id: string;
  readonly amount: number;
  readonly best_before_date: string | null;
  readonly purchased_date: string | null;
  readonly open: number;
  readonly note: string | null;
}
