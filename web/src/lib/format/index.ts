// Owner WP: P1-10
/**
 * Formatting helpers (fixed `en` locale, ADR-011). Use these instead of ad-hoc `toLocaleString`.
 * Server code builds `FormatOptions` with `getFormatOptions(ctx)` from `@/server/i18n`.
 */
import {
  formatCurrency,
  formatCurrencyInput,
  formatEnergy,
  formatQuantityAmount,
  formatQuantityAmountInput,
  type FormatOptions,
  type NumberInput,
} from "./number";

export * from "./number";
export * from "./date";

export interface Formatter {
  readonly options: FormatOptions;
  quantityAmount(value: NumberInput): string;
  currency(value: NumberInput): string;
  energy(value: NumberInput): string;
  quantityAmountInput(value: NumberInput): string;
  currencyInput(value: NumberInput): string;
}

/** Binds the number helpers to one set of options (user settings + config). */
export function createFormatter(options: FormatOptions): Formatter {
  return {
    options,
    quantityAmount: (value) => formatQuantityAmount(value, options),
    currency: (value) => formatCurrency(value, options),
    energy: (value) => formatEnergy(value, options),
    quantityAmountInput: (value) => formatQuantityAmountInput(value, options),
    currencyInput: (value) => formatCurrencyInput(value, options),
  };
}
