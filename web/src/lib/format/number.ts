// Owner WP: P1-10
/**
 * Number, currency and energy formatting with the fixed `en` locale (ADR-011). Ports of
 * `RefreshLocaleNumberDisplay` / `RefreshLocaleNumberInput` in `public/js/grocy.js`.
 */

const LOCALE = "en";

export interface FormatOptions {
  /** `CURRENCY` setting (ISO 4217 code). */
  readonly currency: string;
  /** `ENERGY_UNIT` setting, for example `kcal`. */
  readonly energyUnit: string;
  /** User setting `stock_decimal_places_amounts`. */
  readonly decimalPlacesAmounts: number;
  /** User setting `stock_decimal_places_prices_display`. */
  readonly decimalPlacesPricesDisplay: number;
  /** User setting `stock_decimal_places_prices_input`. */
  readonly decimalPlacesPricesInput: number;
}

/** Legacy defaults (`config-dist.php`). */
export const DEFAULT_FORMAT_OPTIONS: FormatOptions = {
  currency: "USD",
  energyUnit: "kcal",
  decimalPlacesAmounts: 4,
  decimalPlacesPricesDisplay: 2,
  decimalPlacesPricesInput: 2,
};

export type NumberInput = number | string | null | undefined;

/** Parses a value like `Number.parseFloat`; `null`, `""` and non-numeric text give `null`. */
export function toNumberOrNull(value: NumberInput): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const n = typeof value === "number" ? value : Number.parseFloat(value);
  return Number.isNaN(n) ? null : n;
}

function decimals(value: number): number {
  return Number.isFinite(value) ? Math.min(20, Math.max(0, Math.trunc(value))) : 0;
}

function format(value: NumberInput, options: Intl.NumberFormatOptions): string {
  const n = toNumberOrNull(value);
  if (n === null) {
    return value === null || value === undefined ? "" : String(value);
  }
  return n.toLocaleString(LOCALE, options);
}

/** `.locale-number-quantity-amount`: up to `stock_decimal_places_amounts` decimals, grouped. */
export function formatQuantityAmount(
  value: NumberInput,
  opts: FormatOptions = DEFAULT_FORMAT_OPTIONS,
): string {
  return format(value, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals(opts.decimalPlacesAmounts),
  });
}

/** `.locale-number-currency`: currency style with exactly `stock_decimal_places_prices_display` decimals. */
export function formatCurrency(
  value: NumberInput,
  opts: FormatOptions = DEFAULT_FORMAT_OPTIONS,
): string {
  const places = decimals(opts.decimalPlacesPricesDisplay);
  try {
    return format(value, {
      style: "currency",
      currency: opts.currency,
      minimumFractionDigits: places,
      maximumFractionDigits: places,
    });
  } catch {
    // An invalid CURRENCY code makes Intl throw; show the number and the code instead.
    const text = format(value, { minimumFractionDigits: places, maximumFractionDigits: places });
    return text === "" ? "" : `${text} ${opts.currency}`;
  }
}

/** `.locale-number-generic`: no decimals, grouped. */
export function formatGenericNumber(value: NumberInput): string {
  return format(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

/** Energy value with the `ENERGY_UNIT` suffix, like `<span class="locale-number-generic">…</span> kcal`. */
export function formatEnergy(
  value: NumberInput,
  opts: FormatOptions = DEFAULT_FORMAT_OPTIONS,
): string {
  const text = formatGenericNumber(value);
  return text === "" ? "" : `${text} ${opts.energyUnit}`;
}

/** `.locale-number-input.locale-number-currency`: fixed `stock_decimal_places_prices_input`, no grouping. */
export function formatCurrencyInput(
  value: NumberInput,
  opts: FormatOptions = DEFAULT_FORMAT_OPTIONS,
): string {
  const places = decimals(opts.decimalPlacesPricesInput);
  return format(value, {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
    useGrouping: false,
  });
}

/** `.locale-number-input.locale-number-quantity-amount`: up to `stock_decimal_places_amounts`, no grouping. */
export function formatQuantityAmountInput(
  value: NumberInput,
  opts: FormatOptions = DEFAULT_FORMAT_OPTIONS,
): string {
  return format(value, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals(opts.decimalPlacesAmounts),
    useGrouping: false,
  });
}

/** `.locale-number-input.locale-number-generic`: up to 2 decimals, no grouping. */
export function formatGenericNumberInput(value: NumberInput): string {
  return format(value, { minimumFractionDigits: 0, maximumFractionDigits: 2, useGrouping: false });
}
