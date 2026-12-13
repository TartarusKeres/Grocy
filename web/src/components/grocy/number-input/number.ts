// Owner WP: P4-02
/**
 * Pure number-input logic. Ports of `public/viewjs/components/numberpicker.js`,
 * `views/components/numberpicker.blade.php` and the price part of `RefreshLocaleNumberInput`
 * (`public/js/grocy.js`). The locale is fixed to `en` (ADR-011).
 */
import { DEFAULT_FORMAT_OPTIONS } from "@/lib/format";

/** Which user setting supplies the allowed decimal places. */
export type NumberKind = "amount" | "price" | "generic";

export interface NumberRules {
  /** Lowest allowed value. Legacy default `0`. */
  readonly min?: number;
  /** Highest allowed value; none by default. */
  readonly max?: number | null;
  /** Allowed decimal places (legacy `data-decimals`). */
  readonly decimals: number;
  /** Value that is not allowed (legacy `data-not-equal`). */
  readonly notEqual?: number | null;
  /** Empty is invalid. Legacy default `true`. */
  readonly required?: boolean;
}

/** The subset of user settings the number input reads. */
export type NumberSettings = Readonly<Record<string, unknown>>;

function settingInt(settings: NumberSettings, key: string, fallback: number): number {
  const raw = settings[key];
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? ""), 10);
  return Number.isFinite(n) && n >= 0 ? Math.min(20, Math.trunc(n)) : fallback;
}

/**
 * Decimal places for a kind: `stock_decimal_places_amounts` for amounts,
 * `stock_decimal_places_prices_input` for prices, `0` for generic numbers (numberpicker default).
 */
export function decimalsForKind(kind: NumberKind, settings: NumberSettings): number {
  switch (kind) {
    case "amount":
      return settingInt(
        settings,
        "stock_decimal_places_amounts",
        DEFAULT_FORMAT_OPTIONS.decimalPlacesAmounts,
      );
    case "price":
      return settingInt(
        settings,
        "stock_decimal_places_prices_input",
        DEFAULT_FORMAT_OPTIONS.decimalPlacesPricesInput,
      );
    default:
      return 0;
  }
}

/** The `step` attribute legacy renders: `1`, or `0.01` for 2 decimals. */
export function stepForDecimals(decimals: number): number {
  return decimals <= 0 ? 1 : Number(`0.${"0".repeat(decimals - 1)}1`);
}

const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/**
 * Parses what the user typed. `""` gives `null`, text that is not a number gives `NaN` (so
 * validation can flag it). A comma is read as the decimal separator when there is no dot.
 */
export function parseNumberText(text: string): number | null {
  let t = text.trim();
  if (t === "") {
    return null;
  }
  if (!t.includes(".")) {
    t = t.replace(",", ".");
  }
  return NUMBER_PATTERN.test(t) ? Number.parseFloat(t) : Number.NaN;
}

/** True when `value` has at most `decimals` decimal places (the browser's step check). */
export function hasAtMostDecimals(value: number, decimals: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  const scale = 10 ** Math.max(0, decimals);
  const scaled = value * scale;
  return Math.abs(scaled - Math.round(scaled)) <= 1e-9 * Math.max(1, Math.abs(scaled));
}

/** Removes binary floating-point noise (`2.3 - 1` → `1.3`). */
export function cleanFloat(value: number): number {
  return Number.isFinite(value) ? Number.parseFloat(value.toPrecision(15)) : value;
}

/**
 * Text shown in the input for a value: prices get exactly `decimals` places
 * (`RefreshLocaleNumberInput`), other kinds up to `decimals`. A value with more places than
 * allowed is shown unrounded, so the validation message stays truthful.
 */
export function formatNumberText(value: number | null, decimals: number, kind: NumberKind): string {
  if (value === null || Number.isNaN(value)) {
    return "";
  }
  if (!hasAtMostDecimals(value, decimals)) {
    return String(cleanFloat(value));
  }
  return value.toLocaleString("en", {
    minimumFractionDigits: kind === "price" ? decimals : 0,
    maximumFractionDigits: decimals,
    useGrouping: false,
  });
}

/**
 * Port of the `.locale-number-currency` blur handler (setting
 * `stock_auto_decimal_separator_prices`): `"1234"` with 2 places becomes `12.34`. Returns
 * `null` when the text is left as it is (empty, already has a separator, not digits).
 */
export function applyAutoDecimalSeparator(text: string, places: number): number | null {
  let value = text.trim();
  if (!value || value.includes(".") || value.includes(",") || places <= 0) {
    return null;
  }
  if (!/^[+-]?\d+$/.test(value)) {
    return null;
  }
  if (value.length <= places) {
    value = value.padStart(places, "0");
  }
  return Number.parseFloat(`${value.substring(0, value.length - places)}.${value.slice(-places)}`);
}

/** Up button: `(value || 0) + 1`. Down button: `(value || 1) - 1` (legacy parity). */
export function stepValue(current: number | null, direction: 1 | -1): number {
  const base = current ?? (direction === 1 ? 0 : 1);
  return cleanFloat(base + direction);
}

function show(value: number, decimals: number, minDigits = 0): string {
  return value.toLocaleString("en", {
    minimumFractionDigits: Math.min(minDigits, decimals),
    maximumFractionDigits: decimals,
  });
}

/** The legacy invalid-feedback text for these rules (numberpicker.js MutationObserver). */
export function numberValidationMessage(rules: NumberRules): string {
  const { decimals } = rules;
  const min = show(rules.min ?? 0, decimals);
  const max = rules.max === null || rules.max === undefined ? null : show(rules.max, decimals);
  const notEqual =
    rules.notEqual === null || rules.notEqual === undefined || Number.isNaN(rules.notEqual)
      ? null
      : rules.notEqual;
  if (notEqual !== null) {
    return max === null
      ? `This cannot be lower than ${min} or equal ${show(notEqual, decimals)} and needs to be a valid number with max. ${decimals} decimal places`
      : `This must be between ${min} and ${max}, cannot equal ${show(notEqual, decimals, decimals)} and needs to be a valid number with max. ${decimals} decimal places`;
  }
  return max === null
    ? `This cannot be lower than ${min} and needs to be a valid number with max. ${decimals} decimal places`
    : // Legacy wording, including the missing "be".
      `This must between ${min} and ${max} and needs to be a valid number with max. ${decimals} decimal places`;
}

/** Validates like the legacy `<input type="number">`; returns the legacy message or `null`. */
export function validateNumber(
  value: number | null | undefined,
  rules: NumberRules,
): string | null {
  const required = rules.required ?? true;
  if (value === null || value === undefined) {
    return required ? numberValidationMessage(rules) : null;
  }
  const min = rules.min ?? 0;
  const invalid =
    !Number.isFinite(value) ||
    value < min ||
    (rules.max !== null && rules.max !== undefined && value > rules.max) ||
    (rules.notEqual !== null && rules.notEqual !== undefined && value === rules.notEqual) ||
    !hasAtMostDecimals(value, rules.decimals);
  return invalid ? numberValidationMessage(rules) : null;
}
