// Owner WP: P2-19a
/**
 * Grocycode parsing and formatting (isomorphic). Port of `helpers/Grocycode.php`.
 *
 * A grocycode is `grcy:<type>:<id>[:<extra>...]`, parts separated by `:`:
 * 1. the magic `grcy` (case-sensitive),
 * 2. the type: `p` product, `c` chore, `r` recipe (`b` battery is dropped by ADR-011),
 * 3. the object id,
 * 4. any number of extra fields. Product codes of a stock entry carry its `stock_id` as the first.
 *
 * Legacy quirks kept: the id may be missing (`grcy:p` is valid, its id reads as `''`), the id and the
 * extra fields are not checked (any text without `:`), and formatting simply joins the parts.
 */

export const GROCYCODE_MAGIC = "grcy";

/** Grocycode type identifiers (legacy `Grocycode::PRODUCT|CHORE|RECIPE`). */
export const GROCYCODE_TYPE = {
  PRODUCT: "p",
  CHORE: "c",
  RECIPE: "r",
} as const;

export type GrocycodeType = (typeof GROCYCODE_TYPE)[keyof typeof GROCYCODE_TYPE];

/** Legacy `Grocycode::BATTERY`: still recognised, but batteries are dropped (ADR-011). */
export const UNSUPPORTED_GROCYCODE_TYPES = ["b"] as const;

const SUPPORTED_TYPES: readonly string[] = Object.values(GROCYCODE_TYPE);

export interface Grocycode {
  readonly type: GrocycodeType;
  /** The object id as text (legacy keeps it as a string; `''` when the code has none). */
  readonly id: string;
  /** Fields after the id (product codes: `[stock_id]` for a stock entry). */
  readonly extra: readonly string[];
}

export type GrocycodeParseError =
  /** Does not start with the `grcy` part (legacy `Not a Grocycode`). */
  | "not-grocycode"
  /** The type is not one of legacy `Grocycode::$Items` (legacy `Unknown Grocycode type`). */
  | "unknown-type"
  /** A legacy type of a dropped feature (`b`, battery; ADR-011). */
  | "unsupported-type";

export type GrocycodeParseResult =
  | { readonly ok: true; readonly grocycode: Grocycode }
  | { readonly ok: false; readonly error: GrocycodeParseError; readonly type?: string };

/** Port of `Grocycode::__construct($code)` / `setFromCode`, returning the failure instead of throwing. */
export function parseGrocycode(code: string): GrocycodeParseResult {
  const parts = code.split(":");
  if (parts[0] !== GROCYCODE_MAGIC) {
    return { ok: false, error: "not-grocycode" };
  }
  const type = parts[1];
  if (type === undefined || !SUPPORTED_TYPES.includes(type)) {
    const unsupported = (UNSUPPORTED_GROCYCODE_TYPES as readonly string[]).includes(type ?? "");
    return {
      ok: false,
      error: unsupported ? "unsupported-type" : "unknown-type",
      ...(type === undefined ? {} : { type }),
    };
  }
  return {
    ok: true,
    grocycode: { type: type as GrocycodeType, id: parts[2] ?? "", extra: parts.slice(3) },
  };
}

/** The grocycode, or null when `code` is not a supported grocycode. */
export function tryParseGrocycode(code: string): Grocycode | null {
  const result = parseGrocycode(code);
  return result.ok ? result.grocycode : null;
}

/** Port of `Grocycode::Validate` for the supported types (battery codes are not valid any more). */
export function isGrocycode(code: string): boolean {
  return parseGrocycode(code).ok;
}

/**
 * Port of `Grocycode::__toString`: `grcy:<type>:<id>[:<extra>...]`.
 * Ids may be numbers; extra fields are appended as given.
 */
export function formatGrocycode(
  type: GrocycodeType,
  id: string | number,
  extra: readonly (string | number)[] = [],
): string {
  return [GROCYCODE_MAGIC, type, String(id), ...extra.map(String)].join(":");
}

/** `grcy:p:<productId>` (legacy product grocycode and `product_barcodes_view` rows). */
export function productGrocycode(productId: string | number): string {
  return formatGrocycode(GROCYCODE_TYPE.PRODUCT, productId);
}

/** `grcy:p:<product_id>:<stock_id>` (legacy `StockEntryGrocycodeImage`). */
export function stockEntryGrocycode(entry: {
  readonly product_id: string | number;
  readonly stock_id: string;
}): string {
  return formatGrocycode(GROCYCODE_TYPE.PRODUCT, entry.product_id, [entry.stock_id]);
}

/** `grcy:c:<choreId>`. */
export function choreGrocycode(choreId: string | number): string {
  return formatGrocycode(GROCYCODE_TYPE.CHORE, choreId);
}

/** `grcy:r:<recipeId>`. */
export function recipeGrocycode(recipeId: string | number): string {
  return formatGrocycode(GROCYCODE_TYPE.RECIPE, recipeId);
}

/**
 * The object id a picker should select for `input`, or null (port of the grocycode branch of
 * `productpicker.js` / `recipepicker.js` / `choretracking.js`: only a code of the picker's own type
 * selects anything). Use `isGrocycode` first to tell grocycodes from plain barcodes.
 */
export function grocycodeIdForType(input: string, type: GrocycodeType): string | null {
  const gc = tryParseGrocycode(input);
  return gc !== null && gc.type === type ? gc.id : null;
}
