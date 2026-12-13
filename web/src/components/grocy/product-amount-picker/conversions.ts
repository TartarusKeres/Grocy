// Owner WP: P4-06
/**
 * Pure logic of the product amount picker (port of `public/viewjs/components/productamountpicker.js`):
 * the quantity unit options from `quantity_unit_conversions_resolved`, the conversion to the
 * destination (stock) unit, the "This equals …" hint and the amount limits.
 */
import { __n, __t } from "@/i18n";
import { formatQuantityAmount, DEFAULT_FORMAT_OPTIONS } from "@/lib/format";

/** The columns of a `quantity_unit_conversions_resolved` row the picker needs. */
export interface ResolvedConversion {
  readonly product_id: number | null;
  readonly from_qu_id: number | null;
  readonly to_qu_id: number | null;
  readonly to_qu_name: string | null;
  readonly to_qu_name_plural: string | null;
  readonly factor: number | string | null;
}

/** The columns of a `quantity_units` row the picker needs. */
export interface QuantityUnitLike {
  readonly id: number;
  readonly name: string;
  readonly name_plural?: string | null;
}

/** One option of the unit select. `factor`: 1 destination unit = `factor` of this unit. */
export interface QuOption {
  readonly id: number;
  readonly name: string;
  readonly namePlural: string;
  readonly factor: number;
}

function toFactor(value: number | string | null): number {
  const n = typeof value === "number" ? value : Number.parseFloat(value ?? "");
  return Number.isFinite(n) ? n : 1;
}

/**
 * Port of `ProductAmountPicker.Reload`: the conversions of `productId` that start or end at the
 * destination unit, one option per `to_qu_id` (the first row wins, like legacy), in row order.
 * The destination unit itself always gets factor 1.
 */
export function buildQuOptions(
  conversions: readonly ResolvedConversion[],
  productId: number,
  destinationQuId: number,
): QuOption[] {
  const options: QuOption[] = [];
  const seen = new Set<number>();
  for (const c of conversions) {
    if (Number(c.product_id) !== productId || c.to_qu_id === null) continue;
    const toId = Number(c.to_qu_id);
    const fromId = Number(c.from_qu_id);
    if ((fromId !== destinationQuId && toId !== destinationQuId) || seen.has(toId)) continue;
    seen.add(toId);
    const name = c.to_qu_name ?? "";
    options.push({
      id: toId,
      name,
      namePlural: c.to_qu_name_plural || name,
      factor: toId === destinationQuId ? 1 : toFactor(c.factor),
    });
  }
  return options;
}

/** Port of `ProductAmountPicker.AllowAnyQu`: every unit, factor 1 (no conversion). */
export function anyQuOptions(units: readonly QuantityUnitLike[]): QuOption[] {
  return units.map((u) => ({
    id: Number(u.id),
    name: u.name,
    namePlural: u.name_plural || u.name,
    factor: 1,
  }));
}

/** Legacy `DEFAULT_MIN_AMOUNT` (BaseController): `1` without decimals, else `10^-decimals`. */
export function defaultMinAmount(decimals: number): number {
  return decimals <= 0 ? 1 : Number(`0.${"0".repeat(decimals - 1)}1`);
}

/**
 * The hidden `#amount`: the display amount in the destination unit, rounded like legacy
 * (`toFixed(max(decimals, 1))`). `null` when there is no valid amount or unit.
 */
export function toDestinationAmount(
  displayAmount: number | null,
  factor: number | null,
  decimals: number,
): number | null {
  if (displayAmount === null || !Number.isFinite(displayAmount) || !factor) return null;
  return Number((displayAmount / factor).toFixed(Math.max(decimals, 1)));
}

/** A destination-unit amount shown in a unit (legacy initial value conversion `amount * factor`). */
export function toDisplayAmount(
  destinationAmount: number | null,
  factor: number | null,
  decimals: number,
): number | null {
  if (destinationAmount === null || !Number.isFinite(destinationAmount)) return null;
  return Number((destinationAmount * (factor ?? 1)).toFixed(Math.max(decimals, 0)));
}

/**
 * The `#qu-conversion-info` text, `null` when hidden: no amount, no unit, the destination unit
 * itself selected, or "any unit" mode.
 */
export function conversionHint(
  displayAmount: number | null,
  selected: QuOption | null,
  destination: { name: string; namePlural: string } | null,
  decimals: number,
  anyQu = false,
): string | null {
  if (anyQu || !selected || !destination || !displayAmount || !Number.isFinite(displayAmount)) {
    return null;
  }
  if (selected.name === destination.name) return null;
  const destinationAmount = displayAmount / selected.factor;
  const unit = __n(destinationAmount, destination.name, destination.namePlural);
  const amount = formatQuantityAmount(destinationAmount, {
    ...DEFAULT_FORMAT_OPTIONS,
    decimalPlacesAmounts: decimals,
  });
  return __t("This equals %1$s %2$s", amount, unit);
}

/** Where the picker is used with tare weight handling (legacy purchase / consume / inventory). */
export type TareWeightFlow = "purchase" | "consume" | "inventory";

/**
 * Amount limits of a product with tare weight handling (the whole container is weighed; the unit
 * is locked to the stock unit, so no factor applies):
 * purchase `min = tare + stock`, consume `min = tare`, `max = stock + tare`, inventory `min = tare`.
 */
export function tareWeightLimits(
  flow: TareWeightFlow,
  tareWeight: number,
  stockAmount: number,
  decimals: number,
): { min: number; max: number | null } {
  switch (flow) {
    case "purchase":
      return { min: tareWeight + stockAmount, max: null };
    case "consume":
      return { min: tareWeight, max: Number((stockAmount + tareWeight).toFixed(decimals)) };
    case "inventory":
      return { min: tareWeight, max: null };
  }
}

export const TARE_WEIGHT_INFO =
  "Tare weight handling enabled - please weigh the whole container, the amount to be posted will be automatically calculated";
export const QU_REQUIRED_MESSAGE = "A quantity unit is required";
