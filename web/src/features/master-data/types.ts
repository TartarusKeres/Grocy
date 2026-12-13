// Owner WP: P5-04
/** Row shapes the master data pages pass from the server loaders to the client components. */

/** A location, store or product group (the three "simple" master data entities). */
export interface SimpleEntityRow {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly active: number;
  /** Locations only. */
  readonly is_freezer?: number;
  /** Product groups only: active products in the group. */
  readonly product_count?: number;
}

export interface QuantityUnitRow {
  readonly id: number;
  readonly name: string;
  readonly name_plural: string | null;
  readonly description: string | null;
  readonly active: number;
}

export interface QuConversionRow {
  readonly id: number;
  readonly from_qu_id: number;
  readonly to_qu_id: number;
  readonly factor: number;
  readonly product_id: number | null;
}

export interface ResolvedConversionRow {
  readonly id: number;
  readonly from_qu_id: number | null;
  readonly to_qu_id: number | null;
  readonly factor: number | null;
}

export interface ProductRef {
  readonly id: number;
  readonly name: string;
  readonly qu_id_stock: number | null;
}
