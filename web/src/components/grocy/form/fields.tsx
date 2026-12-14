// Owner WP: P4-02
"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, type ComponentProps, type ReactNode } from "react";
import {
  useController,
  type FieldPath,
  type FieldValues,
  type UseControllerReturn,
} from "react-hook-form";

import { NumberInput, useNumberSettings, validateNumber } from "@/components/grocy/number-input";
import type { NumberKind } from "@/components/grocy/number-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { useGrocyFormContext } from "./grocy-form";

export interface BaseFieldProps<T extends FieldValues> {
  name: FieldPath<T>;
  label: ReactNode;
  /** Help text under the control (legacy question-mark tooltip). */
  hint?: ReactNode;
  /** Defaults to the field name (legacy ids equal the input names). */
  id?: string;
  /** Marks the control `aria-required`; the rule itself belongs in the schema. */
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

function fieldId(name: string, id?: string): string {
  return id ?? name.replace(/[^\w-]/g, "-");
}

function FieldShell({
  id,
  label,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}

function a11y(id: string, hint: ReactNode, error: string | undefined, required?: boolean) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
    "aria-required": required || undefined,
  } as const;
}

type Ctl<T extends FieldValues> = UseControllerReturn<T, FieldPath<T>>;

/** The controller split into plain field props, the element ref callback and the error text. */
function useField<T extends FieldValues>(name: FieldPath<T>, disabled?: boolean) {
  const ctl: Ctl<T> = useController<T, FieldPath<T>>({ name, disabled });
  const { ref: inputRef, ...field } = ctl.field;
  return { field, inputRef, error: ctl.fieldState.error?.message };
}

// --- text ---------------------------------------------------------------------------------

export interface TextFieldProps<T extends FieldValues>
  extends
    BaseFieldProps<T>,
    Omit<
      ComponentProps<"input">,
      "name" | "id" | "value" | "defaultValue" | "onChange" | "disabled" | "required" | "className"
    > {}

export function TextField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required,
  disabled,
  className,
  type = "text",
  ...input
}: TextFieldProps<T>) {
  const { field, inputRef, error } = useField<T>(name, disabled);
  const id = fieldId(name, idProp);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <Input
        {...input}
        {...a11y(id, hint, error, required)}
        type={type}
        name={field.name}
        ref={inputRef}
        disabled={field.disabled}
        value={(field.value as string | null | undefined) ?? ""}
        onChange={(e) => field.onChange(e.target.value)}
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
}

export interface TextareaFieldProps<T extends FieldValues>
  extends
    BaseFieldProps<T>,
    Omit<
      ComponentProps<"textarea">,
      "name" | "id" | "value" | "defaultValue" | "onChange" | "disabled" | "required" | "className"
    > {}

export function TextareaField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required,
  disabled,
  className,
  ...textarea
}: TextareaFieldProps<T>) {
  const { field, inputRef, error } = useField<T>(name, disabled);
  const id = fieldId(name, idProp);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <Textarea
        {...textarea}
        {...a11y(id, hint, error, required)}
        name={field.name}
        ref={inputRef}
        disabled={field.disabled}
        value={(field.value as string | null | undefined) ?? ""}
        onChange={(e) => field.onChange(e.target.value)}
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
}

// --- number -------------------------------------------------------------------------------

export interface NumberFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  kind?: NumberKind;
  decimals?: number;
  /** Legacy default `0`. */
  min?: number;
  max?: number | null;
  /** Value that is not allowed (legacy `data-not-equal`). */
  notEqual?: number | null;
  unit?: string;
  autoDecimalSeparator?: boolean;
  placeholder?: string;
  onKeyDown?: ComponentProps<"input">["onKeyDown"];
}

/**
 * Number input bound to the form. Validates itself with the legacy rules and message;
 * `required` defaults to true like the numberpicker.
 */
export function NumberField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required = true,
  disabled,
  className,
  kind = "generic",
  decimals: decimalsProp,
  min = 0,
  max = null,
  notEqual = null,
  ...input
}: NumberFieldProps<T>) {
  const { field, inputRef, error } = useField<T>(name, disabled);
  const { registerValidator } = useGrocyFormContext();
  const settings = useNumberSettings(kind);
  const decimals = decimalsProp ?? settings.decimals;
  const id = fieldId(name, idProp);

  useEffect(
    () =>
      registerValidator(name, (value) =>
        validateNumber(typeof value === "number" ? value : null, {
          min,
          max,
          decimals,
          notEqual,
          required,
        }),
      ),
    [registerValidator, name, min, max, decimals, notEqual, required],
  );

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <NumberInput
        {...input}
        {...a11y(id, hint, error, required)}
        kind={kind}
        decimals={decimals}
        min={min}
        max={max}
        name={field.name}
        ref={inputRef}
        disabled={field.disabled}
        value={(field.value as number | null | undefined) ?? null}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
}

// --- select -------------------------------------------------------------------------------

export interface SelectOption {
  readonly value: string | number;
  readonly label: ReactNode;
  readonly disabled?: boolean;
}

const NONE = "__none__";

export interface SelectFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  options: readonly SelectOption[];
  /** Label of an empty first option that sets the value to `null` (legacy `<option></option>`). */
  emptyOption?: ReactNode;
  placeholder?: ReactNode;
}

export function SelectField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required,
  disabled,
  className,
  options,
  emptyOption,
  placeholder,
}: SelectFieldProps<T>) {
  const { field, inputRef, error } = useField<T>(name, disabled);
  const id = fieldId(name, idProp);
  const byKey = useMemo(() => new Map(options.map((o) => [String(o.value), o])), [options]);
  const current = field.value as string | number | null | undefined;
  const value =
    current === null || current === undefined || current === ""
      ? emptyOption !== undefined
        ? NONE
        : ""
      : String(current);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <Select
        name={field.name}
        disabled={field.disabled}
        value={value}
        onValueChange={(key) => {
          field.onChange(key === NONE ? null : (byKey.get(key)?.value ?? key));
          field.onBlur();
        }}
      >
        <SelectTrigger ref={inputRef} className="w-full" {...a11y(id, hint, error, required)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {emptyOption !== undefined ? (
            <SelectItem value={NONE}>{emptyOption || " "}</SelectItem>
          ) : null}
          {options.map((o) => (
            <SelectItem key={String(o.value)} value={String(o.value)} disabled={o.disabled}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldShell>
  );
}

// --- checkbox / switch --------------------------------------------------------------------

function ToggleShell({
  id,
  label,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    // Phones: the whole row (label included) is a 40 px touch target (FIX-009 U1).
    <Field
      orientation="horizontal"
      data-invalid={error ? true : undefined}
      className={cn("max-md:min-h-10 max-md:items-center", className)}
    >
      {children}
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
        <FieldError id={`${id}-error`}>{error}</FieldError>
      </FieldContent>
    </Field>
  );
}

/** Checked state of a stored value: `true`, `1` and `"1"` (legacy 0/1 columns) count as on. */
export function isChecked(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

export interface ToggleFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  /** Store `1`/`0` instead of `true`/`false` (legacy integer columns). */
  numeric?: boolean;
}

export function CheckboxField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required,
  disabled,
  className,
  numeric,
}: ToggleFieldProps<T>) {
  const { field, inputRef, error } = useField<T>(name, disabled);
  const id = fieldId(name, idProp);
  return (
    <ToggleShell id={id} label={label} hint={hint} error={error} className={className}>
      <Checkbox
        {...a11y(id, hint, error, required)}
        name={field.name}
        ref={inputRef}
        disabled={field.disabled}
        checked={isChecked(field.value)}
        onCheckedChange={(checked) => {
          const on = checked === true;
          field.onChange(numeric ? (on ? 1 : 0) : on);
        }}
        onBlur={field.onBlur}
      />
    </ToggleShell>
  );
}

export function SwitchField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required,
  disabled,
  className,
  numeric,
}: ToggleFieldProps<T>) {
  const { field, inputRef, error } = useField<T>(name, disabled);
  const id = fieldId(name, idProp);
  return (
    <ToggleShell id={id} label={label} hint={hint} error={error} className={className}>
      <Switch
        {...a11y(id, hint, error, required)}
        name={field.name}
        ref={inputRef}
        disabled={field.disabled}
        checked={isChecked(field.value)}
        onCheckedChange={(on) => field.onChange(numeric ? (on ? 1 : 0) : on)}
        onBlur={field.onBlur}
      />
    </ToggleShell>
  );
}

// --- color --------------------------------------------------------------------------------

export function ColorField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required,
  disabled,
  className,
}: BaseFieldProps<T>) {
  const { field, inputRef, error } = useField<T>(name, disabled);
  const id = fieldId(name, idProp);
  const value = (field.value as string | null | undefined) ?? "";
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="flex items-center gap-2">
        <Input
          {...a11y(id, hint, error, required)}
          type="color"
          className="h-8 w-14 p-1"
          name={field.name}
          ref={inputRef}
          disabled={field.disabled}
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
          onChange={(e) => field.onChange(e.target.value)}
          onBlur={field.onBlur}
        />
        <span className="font-mono text-sm text-muted-foreground" aria-hidden="true">
          {value}
        </span>
        {value && !required ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear"
            disabled={field.disabled}
            onClick={() => field.onChange("")}
          >
            <X />
          </Button>
        ) : null}
      </div>
    </FieldShell>
  );
}

// --- file ---------------------------------------------------------------------------------

export interface FileFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  accept?: string;
}

/** File picker; the form value is the chosen `File` or `null`. Upload it with `uploadFile`. */
export function FileField<T extends FieldValues>({
  name,
  label,
  hint,
  id: idProp,
  required,
  disabled,
  className,
  accept,
}: FileFieldProps<T>) {
  const { field, inputRef, error } = useField<T>(name, disabled);
  const id = fieldId(name, idProp);
  const file = field.value as File | null | undefined;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="flex items-center gap-2">
        <Input
          {...a11y(id, hint, error, required)}
          key={file ? "set" : "empty"}
          type="file"
          accept={accept}
          name={field.name}
          ref={inputRef}
          disabled={field.disabled}
          onChange={(e) => field.onChange(e.target.files?.[0] ?? null)}
          onBlur={field.onBlur}
        />
        {file ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear"
            disabled={field.disabled}
            onClick={() => field.onChange(null)}
          >
            <X />
          </Button>
        ) : null}
      </div>
    </FieldShell>
  );
}
