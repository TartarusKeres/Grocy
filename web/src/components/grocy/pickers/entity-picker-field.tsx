// Owner WP: P4-05
"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useController, type FieldPath, type FieldValues } from "react-hook-form";

import type { BaseFieldProps } from "@/components/grocy/form/fields";
import { useGrocyFormContext } from "@/components/grocy/form/grocy-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

import { EntityCombobox } from "./entity-combobox";
import { findPrefillOption, type PickerOption } from "./match";

export interface PickerPrefill {
  /** Legacy `prefillById`: select this id. Wins over the name. */
  prefillById?: number | null;
  /** Legacy `prefillByName`: select the first option whose label contains it (case-sensitive). */
  prefillByName?: string | null;
  /**
   * Legacy `nextInputSelector`: CSS selector of the element focused after a prefill selected
   * something.
   */
  nextInputSelector?: string;
}

export interface EntityPickerFieldProps<T extends FieldValues>
  extends Omit<BaseFieldProps<T>, "label">, PickerPrefill {
  label: ReactNode;
  options: readonly PickerOption[];
  /** Legacy `isRequired`: an empty value fails with `invalidFeedback`. */
  required?: boolean;
  /** Legacy `.invalid-feedback` text. */
  invalidFeedback?: string;
  /** Prefill by name also searches the options' search text first (legacy user picker). */
  prefillBySearchText?: boolean;
  /** Icon shown at the end of the label (legacy recipe picker's barcode icon). */
  labelAdornment?: ReactNode;
  resolveText?: (text: string) => number | null | undefined;
  placeholder?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

/**
 * An `EntityCombobox` bound to a `GrocyForm` field (value `number | null`), with the legacy picker
 * behaviour: label, hint, required validation with the legacy message, and prefill by id/name
 * followed by focusing the next input.
 */
export function EntityPickerField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required = false,
  disabled,
  className,
  options,
  invalidFeedback = "This field is required",
  prefillById,
  prefillByName,
  prefillBySearchText = false,
  nextInputSelector,
  labelAdornment,
  resolveText,
  placeholder,
  onKeyDown,
}: EntityPickerFieldProps<T>) {
  const ctl = useController<T, FieldPath<T>>({ name, disabled });
  const { ref, ...field } = ctl.field;
  const error = ctl.fieldState.error?.message;
  const { registerValidator } = useGrocyFormContext();
  const id = idProp ?? name.replace(/[^\w-]/g, "-");
  const value = typeof field.value === "number" ? field.value : null;

  useEffect(
    () =>
      registerValidator(name, (v) =>
        required && (v === null || v === undefined || v === "") ? invalidFeedback : null,
      ),
    [registerValidator, name, required, invalidFeedback],
  );

  // Legacy prefill runs once, when the picker is initialised with its options.
  const prefilled = useRef(false);
  const onChange = field.onChange;
  useEffect(() => {
    if (prefilled.current || options.length === 0) return;
    const hasPrefill =
      (prefillById !== null && prefillById !== undefined) ||
      (prefillByName !== null && prefillByName !== undefined && prefillByName !== "");
    if (!hasPrefill) return;
    prefilled.current = true;
    const option =
      prefillById !== null && prefillById !== undefined
        ? (options.find((o) => o.id === prefillById) ?? null)
        : findPrefillOption(options, prefillByName ?? "", prefillBySearchText);
    if (!option) return;
    onChange(option.id);
    if (nextInputSelector) {
      document.querySelector<HTMLElement>(nextInputSelector)?.focus();
    }
  }, [options, prefillById, prefillByName, prefillBySearchText, nextInputSelector, onChange]);

  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>
        {label}
        {labelAdornment ? <span className="ml-auto">{labelAdornment}</span> : null}
      </FieldLabel>
      <EntityCombobox
        id={id}
        name={field.name}
        ref={ref}
        options={options}
        value={value}
        onChange={field.onChange}
        onBlur={field.onBlur}
        disabled={field.disabled}
        resolveText={resolveText}
        placeholder={placeholder}
        onKeyDown={onKeyDown}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        aria-required={required || undefined}
      />
      {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}
