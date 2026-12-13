// Owner WP: P2-07
import "server-only";

/** Port of the `StockService::TRANSACTION_TYPE_*` constants (services/StockService.php:11-19). */
export const TRANSACTION_TYPE = {
  CONSUME: "consume",
  INVENTORY_CORRECTION: "inventory-correction",
  PRODUCT_OPENED: "product-opened",
  PURCHASE: "purchase",
  SELF_PRODUCTION: "self-production",
  STOCK_EDIT_NEW: "stock-edit-new",
  STOCK_EDIT_OLD: "stock-edit-old",
  TRANSFER_FROM: "transfer_from",
  TRANSFER_TO: "transfer_to",
} as const;

export type TransactionType = (typeof TRANSACTION_TYPE)[keyof typeof TRANSACTION_TYPE];

/** `stock_label_type` of a purchase: 0 = no label, 1 = one label per entry, 2 = one per unit. */
export const STOCK_LABEL_TYPE = { NONE: 0, SINGLE: 1, PER_UNIT: 2 } as const;

/** Legacy "never overdue" due date (`date('2999-12-31')`). */
export const NEVER_DUE_DATE = "2999-12-31";
