// Owner WP: P4-06
"use client";

import { useEffect, useMemo, type ComponentProps, type ReactNode } from "react";
import {
  useController,
  useFormContext,
  useWatch,
  type FieldPath,
  type FieldValues,
  type PathValue,
} from "react-hook-form";

import { NumberField, useGrocyFormContext } from "@/components/grocy/form";
import { useNumberSettings } from "@/components/grocy/number-input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import {
  anyQuOptions,
  buildQuOptions,
  conversionHint,
  defaultMinAmount,
  QU_REQUIRED_MESSAGE,
  TARE_WEIGHT_INFO,
  toDestinationAmount,
  type QuantityUnitLike,
  type QuOption,
  type ResolvedConversion,
} from "./conversions";

const NONE = "__none__";

export interface ProductAmountPickerProps<T extends FieldValues> {
  /** Product whose conversions are offered; `null` before a product is chosen. */
  productId: number | null;
  /** The unit the amount is converted to (usually the product's stock unit). */
  destinationQuId: number | null;
  /** Rows of `quantity_unit_conversions_resolved` (at least those of `productId`). */
  conversions: readonly ResolvedConversion[];
  /** All quantity units: names of the destination unit and the "any unit" options. */
  quantityUnits: readonly QuantityUnitLike[];
  /** Field of the typed amount (legacy `display_amount`). */
  displayAmountName?: FieldPath<T>;
  /** Field of the selected unit (legacy `qu_id`). */
  quIdName?: FieldPath<T>;
  /** Field that receives the amount in the destination unit (legacy hidden `amount`). */
  amountName?: FieldPath<T>;
  /** Unit selected when the options change and the current one is not offered. */
  defaultQuId?: number | null;
  /** Port of `AllowAnyQu`: every unit, no conversion. */
  allowAnyQu?: boolean;
  label?: ReactNode;
  /** The unit is required (legacy `isRequired`, default true). */
  required?: boolean;
  /** Allows 0 (legacy `allowZero`); otherwise the minimum is `DEFAULT_MIN_AMOUNT`. */
  allowZero?: boolean;
  /** Overrides the minimum (legacy pages set `min` on `#display_amount`, e.g. tare weight). */
  min?: number;
  max?: number | null;
  /** Value the amount must not equal (legacy `data-not-equal`, e.g. inventory's current stock). */
  notEqual?: number | null;
  /** Tare weight handling: unit locked to the destination unit and the info text shown. */
  tareWeightHandling?: boolean;
  /** Extra help above the inputs (legacy `additionalHtmlContextHelp`). */
  contextHelp?: ReactNode;
  /** Extra elements below (legacy `additionalHtmlElements`). */
  children?: ReactNode;
  className?: string;
  disabled?: boolean;
  onAmountKeyDown?: ComponentProps<"input">["onKeyDown"];
}

/**
 * Port of the `productamountpicker` component: amount + quantity unit, converted to the
 * destination unit with the "This equals X Pieces" hint. Must be used inside `<GrocyForm>`.
 */
export function ProductAmountPicker<T extends FieldValues>({
  productId,
  destinationQuId,
  conversions,
  quantityUnits,
  displayAmountName = "display_amount" as FieldPath<T>,
  quIdName = "qu_id" as FieldPath<T>,
  amountName = "amount" as FieldPath<T>,
  defaultQuId = null,
  allowAnyQu = false,
  label = "Amount",
  required = true,
  allowZero = false,
  min,
  max = null,
  notEqual = null,
  tareWeightHandling = false,
  contextHelp,
  children,
  className,
  disabled,
  onAmountKeyDown,
}: ProductAmountPickerProps<T>) {
  const { setValue, control } = useFormContext<T>();
  const { registerValidator } = useGrocyFormContext();
  const { decimals } = useNumberSettings("amount");

  const options: QuOption[] = useMemo(() => {
    if (allowAnyQu) return anyQuOptions(quantityUnits);
    if (productId === null || destinationQuId === null) return [];
    return buildQuOptions(conversions, productId, destinationQuId);
  }, [allowAnyQu, quantityUnits, conversions, productId, destinationQuId]);

  const destination = useMemo(() => {
    const qu = quantityUnits.find((u) => Number(u.id) === destinationQuId);
    return qu ? { name: qu.name, namePlural: qu.name_plural || qu.name } : null;
  }, [quantityUnits, destinationQuId]);

  const quCtl = useController<T, FieldPath<T>>({ name: quIdName, control });
  const { ref: quRef, ...quField } = quCtl.field;
  const quError = quCtl.fieldState.error?.message;
  const rawQuId = quField.value as number | string | null | undefined;
  const quId = rawQuId === null || rawQuId === undefined || rawQuId === "" ? null : Number(rawQuId);
  const displayAmount = useWatch<T>({ name: displayAmountName, control }) as
    number | null | undefined;

  // Keep the selected unit valid for the current options (product change, tare weight lock).
  useEffect(() => {
    const offered = (id: number | null) => id !== null && options.some((o) => o.id === id);
    let next = quId;
    if (tareWeightHandling && offered(destinationQuId)) next = destinationQuId;
    else if (!offered(quId)) {
      next = offered(defaultQuId)
        ? defaultQuId
        : options.length === 1
          ? (options[0]?.id ?? null)
          : null;
    }
    if (next !== quId && (next !== null || options.length > 0 || quId !== null)) {
      setValue(quIdName, next as PathValue<T, FieldPath<T>>, { shouldDirty: false });
    }
  }, [options, quId, defaultQuId, destinationQuId, tareWeightHandling, quIdName, setValue]);

  const selected = options.find((o) => o.id === quId) ?? null;

  // The hidden destination amount follows the display amount and the unit factor.
  const destinationAmount = toDestinationAmount(
    typeof displayAmount === "number" ? displayAmount : null,
    selected?.factor ?? null,
    decimals,
  );
  useEffect(() => {
    setValue(amountName, destinationAmount as PathValue<T, FieldPath<T>>, { shouldDirty: false });
  }, [amountName, destinationAmount, setValue]);

  useEffect(
    () =>
      required
        ? registerValidator(quIdName, (value) =>
            value === null || value === undefined || value === "" ? QU_REQUIRED_MESSAGE : null,
          )
        : undefined,
    [registerValidator, quIdName, required],
  );

  const hint = conversionHint(
    typeof displayAmount === "number" ? displayAmount : null,
    selected,
    destination,
    decimals,
    allowAnyQu,
  );

  const minAmount = min ?? (allowZero ? 0 : defaultMinAmount(decimals));
  const quLocked =
    disabled || tareWeightHandling || (!allowAnyQu && options.length <= 1) || options.length === 0;
  const selectId = String(quIdName).replace(/[^\w-]/g, "-");
  const hintId = `${selectId}-conversion-info`;

  return (
    <div className={cn("flex flex-col gap-2", className)} data-slot="product-amount-picker">
      {tareWeightHandling ? (
        <p className="text-sm text-sky-700 italic dark:text-sky-400" data-slot="tare-weight-info">
          {TARE_WEIGHT_INFO}
        </p>
      ) : null}
      {contextHelp}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <NumberField<T>
          name={displayAmountName}
          id={String(displayAmountName).replace(/[^\w-]/g, "-")}
          label={label}
          kind="amount"
          min={minAmount}
          max={max}
          notEqual={notEqual}
          disabled={disabled}
          className="sm:col-span-5"
          onKeyDown={onAmountKeyDown}
        />
        <Field data-invalid={quError ? true : undefined} className="sm:col-span-7">
          <FieldLabel htmlFor={selectId}>Quantity unit</FieldLabel>
          <Select
            name={quField.name}
            disabled={quLocked}
            value={quId === null ? (required ? "" : NONE) : String(quId)}
            onValueChange={(key) => {
              quField.onChange(key === NONE ? null : Number(key));
              quField.onBlur();
            }}
          >
            <SelectTrigger
              ref={quRef}
              id={selectId}
              className="w-full"
              aria-invalid={quError ? true : undefined}
              aria-required={required || undefined}
              aria-describedby={quError ? `${selectId}-error` : undefined}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {!required ? <SelectItem value={NONE}> </SelectItem> : null}
              {options.map((o) => (
                <SelectItem key={o.id} value={String(o.id)}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id={`${selectId}-error`}>{quError}</FieldError>
        </Field>
      </div>
      {hint ? (
        <p id={hintId} className="text-sm text-sky-700 dark:text-sky-400" aria-live="polite">
          {hint}
        </p>
      ) : null}
      {children}
    </div>
  );
}
