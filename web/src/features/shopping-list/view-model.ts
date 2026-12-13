// Owner WP: P5-12
/**
 * Pure helpers of the shopping list page: the per-row amount computation of
 * `views/shoppinglist.blade.php`, the status filter and the stock-add workflow URL.
 */
import type { ShoppingListItemView } from "./types";

/** Legacy status filter values (hidden status column of `#shoppinglist-table`). */
export const STATUS_FILTER = {
  belowMinStock: "belowminstockamount",
  done: "xxDONExx",
  undone: "xxUNDONExx",
} as const;

export const STATUS_FILTER_OPTIONS = [
  { value: STATUS_FILTER.belowMinStock, label: "Below min. stock amount" },
  { value: STATUS_FILTER.done, label: "Only done items" },
  { value: STATUS_FILTER.undone, label: "Only undone items" },
] as const;

/** The hidden status text of a row (searchable like legacy). */
export function statusText(item: Pick<ShoppingListItemView, "below_min_stock" | "done">): string {
  return `${item.below_min_stock ? `${STATUS_FILTER.belowMinStock} ` : ""}${
    item.done === 1 ? STATUS_FILTER.done : STATUS_FILTER.undone
  }`;
}

/** Rows matching the Status select (`""` = all). */
export function filterByStatus<T extends Pick<ShoppingListItemView, "below_min_stock" | "done">>(
  items: readonly T[],
  status: string,
): T[] {
  if (!status) return [...items];
  return items.filter((item) => statusText(item).split(" ").includes(status));
}

export interface RowConversion {
  readonly product_id: number | null;
  readonly from_qu_id: number | null;
  readonly to_qu_id: number | null;
  readonly factor: number | null;
}

/**
 * Port of the Blade row computation: a product item's stored amount (stock unit) times the
 * resolved conversion stock unit → item unit (when there is one), rounded up with
 * `shopping_list_round_up` (which also recomputes the last price total as `price * amount`).
 * Note-only items keep their amount.
 */
export function displayAmount(
  item: {
    readonly product_id: number | null;
    readonly amount: number;
    readonly qu_id: number | null;
    readonly price: number | null;
    readonly last_price_total: number | null;
  },
  stockQuId: number | null,
  conversions: readonly RowConversion[],
  roundUp: boolean,
): { amount: number; last_price_total: number | null } {
  if (item.product_id === null) {
    return { amount: item.amount, last_price_total: item.last_price_total };
  }
  let amount = item.amount;
  const conversion = conversions.find(
    (c) =>
      c.product_id === item.product_id && c.from_qu_id === stockQuId && c.to_qu_id === item.qu_id,
  );
  if (conversion && conversion.factor !== null) amount = amount * conversion.factor;
  let total = item.last_price_total;
  if (roundUp) {
    amount = Math.ceil(amount);
    total = item.price === null ? null : item.price * amount;
  }
  return { amount, last_price_total: total };
}

/**
 * The purchase page of the "Add this item to stock" workflow (legacy
 * `/purchase?embedded&flow=shoppinglistitemtostock&product=&amount=&listitemid=&quId=`).
 */
export function purchaseUrl(
  item: Pick<ShoppingListItemView, "id" | "product_id" | "amount" | "qu_id">,
  returnTo: string,
): string {
  const params = new URLSearchParams({
    flow: "shoppinglistitemtostock",
    product: String(item.product_id ?? ""),
    amount: String(item.amount),
    listitemid: String(item.id),
    quId: String(item.qu_id ?? ""),
    returnto: returnTo,
  });
  return `/purchase?${params.toString()}`;
}

/** Items the "Add all list items to stock" workflow steps through (rows with a product). */
export function stockAddItems<T extends Pick<ShoppingListItemView, "product_id">>(
  items: readonly T[],
): T[] {
  return items.filter((item) => item.product_id !== null);
}

/** SQLite `ORDER BY x COLLATE NOCASE` (ASCII folding; NULL first). */
export function compareNoCase(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  const x = a.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const y = b.replace(/[A-Z]/g, (c) => c.toLowerCase());
  return x < y ? -1 : x > y ? 1 : 0;
}
