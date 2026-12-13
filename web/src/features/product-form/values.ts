// Owner WP: P5-06
/**
 * Pure logic of the product form: ports of the value handling in `public/viewjs/productform.js`
 * and the defaults/hidden inputs of `views/productform.blade.php`.
 */
import type { ProductFormFlags, ProductFormQuery, ProductPresets, ProductRow } from "./types";

/** The form values (legacy field names; `product_id` of the picker is `parent_product_id` here). */
export interface ProductFormValues {
  name: string;
  active: number;
  parent_product_id: number | null;
  description: string;
  location_id: number | null;
  default_consume_location_id: number | null;
  move_on_open: number;
  shopping_location_id: number | null;
  min_stock_amount: number | null;
  cumulate_min_stock_amount_of_sub_products: number;
  treat_opened_as_out_of_stock: number;
  due_type: number;
  default_best_before_days: number | null;
  default_best_before_days_after_open: number | null;
  default_best_before_days_after_freezing: number | null;
  default_best_before_days_after_thawing: number | null;
  should_not_be_frozen: number;
  product_group_id: number | null;
  qu_id_stock: number | null;
  qu_id_purchase: number | null;
  qu_id_consume: number | null;
  qu_id_price: number | null;
  enable_tare_weight_handling: number;
  tare_weight: number | null;
  not_check_stock_fulfillment_for_recipes: number;
  calories: number | null;
  quick_consume_amount: number | null;
  quick_open_amount: number | null;
  default_purchase_price_type: number;
  disable_open: number;
  hide_on_stock_overview: number;
  no_own_stock: number;
}

export const QU_FIELDS = ["qu_id_purchase", "qu_id_consume", "qu_id_price"] as const;

/** Legacy `flow` values that prefill the name / apply the presets. */
export const FLOW_WITH_NAME = "InplaceNewProductWithName";

const bit = (value: boolean): number => (value ? 1 : 0);

/**
 * Initial values: the product's columns in edit mode, else the Blade create defaults plus the
 * `product_presets_*` user settings (legacy JS block `Grocy.EditMode === "create"`; the
 * label-type preset is dropped by ADR-011).
 */
export function initialValues(
  product: ProductRow | null,
  presets: ProductPresets,
  flags: ProductFormFlags,
  query?: Pick<ProductFormQuery, "flow" | "name">,
): ProductFormValues {
  if (product) {
    return {
      name: product.name,
      active: product.active === 1 ? 1 : 0,
      parent_product_id: product.parent_product_id,
      description: product.description ?? "",
      location_id: product.location_id,
      default_consume_location_id: product.default_consume_location_id,
      move_on_open: bit(product.move_on_open === 1),
      shopping_location_id: product.shopping_location_id,
      min_stock_amount: product.min_stock_amount,
      cumulate_min_stock_amount_of_sub_products: bit(
        product.cumulate_min_stock_amount_of_sub_products === 1,
      ),
      treat_opened_as_out_of_stock: bit(product.treat_opened_as_out_of_stock === 1),
      // Blade checks "Best before date" unless due_type is 2.
      due_type: product.due_type === 2 ? 2 : 1,
      default_best_before_days: product.default_best_before_days,
      default_best_before_days_after_open: product.default_best_before_days_after_open,
      default_best_before_days_after_freezing: product.default_best_before_days_after_freezing,
      default_best_before_days_after_thawing: product.default_best_before_days_after_thawing,
      should_not_be_frozen: bit(product.should_not_be_frozen === 1),
      product_group_id: product.product_group_id,
      qu_id_stock: product.qu_id_stock,
      qu_id_purchase: product.qu_id_purchase,
      qu_id_consume: product.qu_id_consume,
      qu_id_price: product.qu_id_price,
      enable_tare_weight_handling: bit(product.enable_tare_weight_handling === 1),
      tare_weight: product.tare_weight,
      not_check_stock_fulfillment_for_recipes: bit(
        product.not_check_stock_fulfillment_for_recipes === 1,
      ),
      calories: product.calories,
      quick_consume_amount: product.quick_consume_amount,
      quick_open_amount: product.quick_open_amount,
      default_purchase_price_type: [2, 3].includes(product.default_purchase_price_type)
        ? product.default_purchase_price_type
        : 1,
      disable_open: bit(product.disable_open === 1),
      hide_on_stock_overview: bit(product.hide_on_stock_overview === 1),
      no_own_stock: bit(product.no_own_stock === 1),
    };
  }
  const qu = presets.qu_id !== -1 ? presets.qu_id : null;
  return {
    name: query?.flow === FLOW_WITH_NAME ? (query.name ?? "") : "",
    active: 1,
    parent_product_id: null,
    description: "",
    location_id: presets.location_id !== -1 ? presets.location_id : null,
    default_consume_location_id: null,
    move_on_open: 0,
    shopping_location_id: null,
    min_stock_amount: 0,
    cumulate_min_stock_amount_of_sub_products: 0,
    treat_opened_as_out_of_stock: flags.openedTracking
      ? bit(presets.treat_opened_as_out_of_stock)
      : 0,
    due_type: 1,
    default_best_before_days: presets.default_due_days !== 0 ? presets.default_due_days : 0,
    default_best_before_days_after_open: 0,
    default_best_before_days_after_freezing: 0,
    default_best_before_days_after_thawing: 0,
    should_not_be_frozen: 0,
    product_group_id: presets.product_group_id !== -1 ? presets.product_group_id : null,
    qu_id_stock: qu,
    qu_id_purchase: qu,
    qu_id_consume: qu,
    qu_id_price: qu,
    enable_tare_weight_handling: 0,
    tare_weight: 0,
    not_check_stock_fulfillment_for_recipes: 0,
    calories: 0,
    quick_consume_amount: 1,
    quick_open_amount: 1,
    default_purchase_price_type: 1,
    disable_open: 0,
    hide_on_stock_overview: 0,
    no_own_stock: 0,
  };
}

/**
 * Port of the `#qu_id_stock` change handler: purchase/consume/price units follow the new stock
 * unit when they were empty (and the stock unit is set) or equal to the previous stock unit.
 */
export function unitsAfterStockChange(
  values: Pick<ProductFormValues, (typeof QU_FIELDS)[number]>,
  previousStock: number | null,
  nextStock: number | null,
): Partial<Pick<ProductFormValues, (typeof QU_FIELDS)[number]>> {
  const changes: Partial<Record<(typeof QU_FIELDS)[number], number | null>> = {};
  for (const field of QU_FIELDS) {
    const current = values[field];
    if ((current === null && nextStock !== null) || current === previousStock) {
      changes[field] = nextStock;
    }
  }
  return changes;
}

export interface BodyState {
  readonly flags: ProductFormFlags;
  /** The parent picker is disabled (product is a parent of others): not posted. */
  readonly parentDisabled: boolean;
  /** Minimum stock amount is disabled (parent accumulates sub products): not posted. */
  readonly minStockDisabled: boolean;
}

/**
 * The JSON body of `POST/PUT objects/products`: legacy `$('#product-form').serializeJSON()` with
 * `product_id` renamed to `parent_product_id`. Disabled inputs are not serialised; inputs a
 * disabled feature hides are replaced by the Blade's hidden fallback values; unchecked boxes are
 * `0` (`checkboxUncheckedValue`). Empty values are sent as `null` (the API stores `''` either way).
 */
export function toRequestBody(
  values: ProductFormValues,
  state: BodyState,
): Record<string, unknown> {
  const { flags } = state;
  const body: Record<string, unknown> = {
    name: values.name,
    active: values.active,
    description: values.description,
  };
  if (!state.parentDisabled) body.parent_product_id = values.parent_product_id;

  if (flags.locationTracking) {
    body.location_id = values.location_id;
    body.default_consume_location_id = values.default_consume_location_id;
    if (flags.openedTracking) body.move_on_open = values.move_on_open;
  } else {
    body.location_id = 1;
    body.default_consume_location_id = 1;
  }

  body.shopping_location_id = flags.priceTracking ? values.shopping_location_id : 1;

  if (!state.minStockDisabled) body.min_stock_amount = values.min_stock_amount;
  body.cumulate_min_stock_amount_of_sub_products = values.cumulate_min_stock_amount_of_sub_products;
  if (flags.openedTracking) body.treat_opened_as_out_of_stock = values.treat_opened_as_out_of_stock;

  if (flags.bestBeforeTracking) {
    body.due_type = values.due_type;
    body.default_best_before_days = values.default_best_before_days;
    body.default_best_before_days_after_open = flags.openedTracking
      ? values.default_best_before_days_after_open
      : 1;
  } else {
    body.default_best_before_days = 1;
    body.due_type = 1;
  }

  if (flags.freezing) {
    body.default_best_before_days_after_freezing = values.default_best_before_days_after_freezing;
    body.default_best_before_days_after_thawing = values.default_best_before_days_after_thawing;
    body.should_not_be_frozen = values.should_not_be_frozen;
  } else {
    body.default_best_before_days_after_freezing = 0;
    body.default_best_before_days_after_thawing = 0;
    body.should_not_be_frozen = 0;
  }

  body.product_group_id = values.product_group_id;
  body.qu_id_stock = values.qu_id_stock;
  body.qu_id_purchase = values.qu_id_purchase;
  body.qu_id_consume = values.qu_id_consume;
  body.qu_id_price = values.qu_id_price;
  body.enable_tare_weight_handling = values.enable_tare_weight_handling;
  if (values.enable_tare_weight_handling === 1) body.tare_weight = values.tare_weight;
  body.not_check_stock_fulfillment_for_recipes = flags.recipes
    ? values.not_check_stock_fulfillment_for_recipes
    : 0;
  body.calories = values.calories;
  body.quick_consume_amount = values.quick_consume_amount;
  body.quick_open_amount = values.quick_open_amount;
  if (flags.priceTracking) body.default_purchase_price_type = values.default_purchase_price_type;
  if (flags.openedTracking) body.disable_open = values.disable_open;
  body.hide_on_stock_overview = values.hide_on_stock_overview;
  body.no_own_stock = values.no_own_stock;
  return body;
}

/** A same-origin path (`/…`, not `//…`), else null: `returnto` never leaves the app. */
export function safeReturnPath(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  return value;
}

/** Where to go after a save: "close", a path, or null for "stay and refresh". */
export function redirectAfterSave(
  action: "continue" | "return",
  productId: number,
  name: string,
  query: ProductFormQuery,
): string {
  if (query.closeAfterCreation) return "close";
  const returnTo = safeReturnPath(query.returnto);
  if (returnTo !== null) {
    if (query.flow === null) return returnTo;
    const separator = returnTo.includes("?") ? "&" : "?";
    return `${returnTo}${separator}product-name=${encodeURIComponent(name)}`;
  }
  return action === "return" ? `/products?product=${productId}` : `/product/${productId}`;
}

/**
 * The save action of a submit: the buttons send "continue"/"return"; Enter (`"save"`) uses the
 * legacy `default-submit-button`, "Save & continue" in create mode and "Save & return" in edit mode.
 */
export function saveAction(action: string, isEdit: boolean): "continue" | "return" {
  if (action === "continue" || action === "return") return action;
  return isEdit ? "return" : "continue";
}
