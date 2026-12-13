// Owner WP: P5-11
/**
 * Legacy `StockService::TRANSACTION_TYPE_*` values with their English labels (`$__t($type)`), in
 * the order of `GetClassConstants` (the filter dropdowns list them in this order).
 */
export const TRANSACTION_TYPE_LABELS = {
  consume: "Consume",
  "inventory-correction": "Inventory correction",
  "product-opened": "Product opened",
  purchase: "Purchase",
  "self-production": "Self-production",
  "stock-edit-new": "Stock entry edited (new values)",
  "stock-edit-old": "Stock entry edited (old values)",
  transfer_from: "Transfer From",
  transfer_to: "Transfer To",
} as const satisfies Record<string, string>;

/** `$__t($transaction_type)`: the label, or the raw value for unknown types. */
export function transactionTypeLabel(type: string | null): string {
  if (type === null) return "";
  return (TRANSACTION_TYPE_LABELS as Record<string, string>)[type] ?? type;
}

/** Options of the "Transaction type" filter. */
export const TRANSACTION_TYPE_OPTIONS = Object.entries(TRANSACTION_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);
