// Owner WP: P4-04
/**
 * Pure helpers of the product picker: options with barcodes as search data, resolution of typed or
 * scanned text (grocycodes, barcodes, names) and the legacy prefill lookups.
 */
import type { PickerOption } from "@/components/grocy/pickers";

/** A product the picker offers (legacy `products_view` row: `barcodes` is a comma list). */
export interface PickerProduct {
  readonly id: number;
  readonly name: string;
  /** Comma-separated (legacy `products_view.barcodes`) or a list. */
  readonly barcodes?: string | readonly string[] | null;
}

/** What the picker emits for a selected product. */
export interface ProductSelection {
  readonly product_id: number;
  /**
   * The scanned or typed code that selected the product (a barcode or grocycode), null when it was
   * picked by name. Legacy `#product_id[barcode]`.
   */
  readonly barcode: string | null;
  /** True when `barcode` is a grocycode (legacy `$("#product_id").data("grocycode")`). */
  readonly grocycode: boolean;
  /** The `stock_id` of a stock entry grocycode (`grcy:p:<id>:<stock_id>`), else null. */
  readonly stock_entry_id: string | null;
}

/** The product's barcodes as a list. */
export function barcodesOf(product: PickerProduct): readonly string[] {
  const value = product.barcodes;
  if (value === null || value === undefined) return [];
  if (typeof value === "string") return value.split(",").filter((b) => b !== "");
  return value;
}

/** Picker options: the name as label, the barcodes as search text (legacy `data-additional-searchdata`). */
export function productOptions(products: readonly PickerProduct[]): PickerOption[] {
  return products.map((p) => ({ id: p.id, label: p.name, searchText: barcodesOf(p).join(",") }));
}

/**
 * Resolves scanned or typed text to a product, like legacy's picker blur handler:
 * - `grcy:p:<id>[:<stock_id>]` selects product `<id>` (other grocycodes resolve to nothing);
 * - otherwise a product owning that barcode (case-insensitive) is selected.
 * Names are not resolved here; see `productForName`.
 */
export function resolveProductCode(
  products: readonly PickerProduct[],
  input: string,
): ProductSelection | null {
  if (input === "") return null;
  if (input.startsWith("grcy")) {
    const parts = input.split(":");
    if (parts[1] !== "p") return null;
    const product = products.find((p) => String(p.id) === parts[2]);
    if (!product) return null;
    return {
      product_id: product.id,
      barcode: input,
      grocycode: true,
      stock_entry_id: parts.length === 4 ? (parts[3] ?? null) : null,
    };
  }
  const code = input.toLowerCase();
  const product = products.find((p) => barcodesOf(p).some((b) => b.toLowerCase() === code));
  if (product) {
    return { product_id: product.id, barcode: input, grocycode: false, stock_entry_id: null };
  }
  // FIX-012: a UPC-A (12 digits) and its EAN-13 form (a leading 0) are the same code.
  const twin = upcTwin(input);
  if (twin === null) return null;
  for (const p of products) {
    const stored = barcodesOf(p).find((b) => b === twin);
    if (stored !== undefined) {
      return { product_id: p.id, barcode: stored, grocycode: false, stock_entry_id: null };
    }
  }
  return null;
}

/**
 * The other spelling of a UPC-A: `0` + 12 digits ↔ the 12 digits; null for any other code.
 * Scanners and camera decoders report a UPC-A either way (decision `fix-012-upc-a-ean-13`).
 */
export function upcTwin(code: string): string | null {
  if (/^0\d{12}$/.test(code)) return code.slice(1);
  if (/^\d{12}$/.test(code)) return `0${code}`;
  return null;
}

/** The product whose name equals `text`, ignoring case and surrounding spaces. */
export function productForName(
  products: readonly PickerProduct[],
  text: string,
): PickerProduct | null {
  const t = text.trim().toLowerCase();
  if (t === "") return null;
  return products.find((p) => p.name.toLowerCase() === t) ?? null;
}

/** Legacy `option:contains(input)`: some product name contains the text (case-sensitive). */
export function someNameContains(products: readonly PickerProduct[], text: string): boolean {
  return products.some((p) => p.name.includes(text));
}

/**
 * Legacy prefill by name (`prefillByName` / `?product-name=`): the first product with a barcode
 * containing the text, else the first whose name contains it (both case-sensitive).
 */
export function findProductPrefill(
  products: readonly PickerProduct[],
  name: string,
): PickerProduct | null {
  if (name === "") return null;
  return (
    products.find((p) => barcodesOf(p).some((b) => b.includes(name))) ??
    products.find((p) => p.name.includes(name)) ??
    null
  );
}

/** A selection made by name or id (no code). */
export function plainSelection(productId: number): ProductSelection {
  return { product_id: productId, barcode: null, grocycode: false, stock_entry_id: null };
}
