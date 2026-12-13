// Owner WP: P4-03
"use client";

import { useEffect } from "react";
import { useController, type FieldPath, type FieldValues } from "react-hook-form";

import { useGrocyFormContext } from "@/components/grocy/form/grocy-form";
import type { BaseFieldProps } from "@/components/grocy/form/fields";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

import { DatePicker, DateTimeago, type DatePickerProps } from "./date-picker";
import { isValidPickerValue } from "./date-shortcuts";

export interface DateFieldProps<T extends FieldValues>
  extends
    BaseFieldProps<T>,
    Pick<
      DatePickerProps,
      | "format"
      | "limitEndToNow"
      | "onFocusNext"
      | "shortcut"
      | "earlierThan"
      | "numberPad"
      | "now"
      | "placeholder"
      | "onKeyDown"
    > {
  /** Legacy `limitStartToNow`: dates before now are invalid. */
  limitStartToNow?: boolean;
  /** Legacy `invalidFeedback` ("A due date is required"); shown when the value is not valid. */
  invalidFeedback?: string;
}

/**
 * Date/time picker bound to a `GrocyForm` field (string value, `""` when empty). Validates itself
 * like the legacy picker; `required` defaults to true (legacy `isRequired`).
 */
export function DateField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required = true,
  disabled,
  className,
  limitStartToNow = false,
  invalidFeedback = "This field is required",
  format,
  limitEndToNow,
  now,
  ...picker
}: DateFieldProps<T>) {
  const ctl = useController<T, FieldPath<T>>({ name, disabled });
  const { ref, ...field } = ctl.field;
  const error = ctl.fieldState.error?.message;
  const { registerValidator } = useGrocyFormContext();
  const id = idProp ?? name.replace(/[^\w-]/g, "-");
  const value = (field.value as string | null | undefined) ?? "";

  useEffect(
    () =>
      registerValidator(name, (v) =>
        isValidPickerValue(typeof v === "string" ? v : "", {
          format: format ?? "YYYY-MM-DD",
          required,
          limitEndToNow,
          limitStartToNow,
          now: now?.() ?? new Date(),
        })
          ? null
          : invalidFeedback,
      ),
    [
      registerValidator,
      name,
      format,
      required,
      limitEndToNow,
      limitStartToNow,
      now,
      invalidFeedback,
    ],
  );

  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>
        {label}
        <DateTimeago value={value} now={now} />
      </FieldLabel>
      <DatePicker
        {...picker}
        id={id}
        name={field.name}
        ref={ref}
        format={format}
        limitEndToNow={limitEndToNow}
        now={now}
        disabled={field.disabled}
        value={value}
        onChange={field.onChange}
        onBlur={field.onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        aria-required={required || undefined}
      />
      {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}
