// Owner WP: P4-02
"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import {
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

import {
  applyAutoDecimalSeparator,
  formatNumberText,
  hasAtMostDecimals,
  parseNumberText,
  stepValue,
  type NumberKind,
} from "./number";
import { useNumberSettings } from "./use-number-settings";

type InputProps = Omit<
  ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "step" | "ref"
>;

export interface NumberInputProps extends InputProps {
  /** `number`, `null` for empty, `NaN` while the text is not a number. */
  value: number | null;
  onChange: (value: number | null) => void;
  /** Where the decimal places come from (user settings). Default `generic` (0 places). */
  kind?: NumberKind;
  /** Overrides the decimal places of `kind`. */
  decimals?: number;
  /** Legacy default `0`. */
  min?: number;
  max?: number | null;
  /** Unit shown after the value, for example the quantity unit name. */
  unit?: string;
  /** Overrides the `stock_auto_decimal_separator_prices` setting (prices only). */
  autoDecimalSeparator?: boolean;
  /** Class of the surrounding input group. */
  groupClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

function sameNumber(a: number | null, b: number | null): boolean {
  return a === b || (a !== null && b !== null && Number.isNaN(a) && Number.isNaN(b));
}

/** Overrides InputGroup's whole-group `opacity-50` when the input is disabled (same variant). */
const DISABLED_GROUP_UNDIMMED = "has-disabled:[&:not(:has([popover]_:disabled))]:opacity-100";

/**
 * Port of the numberpicker component: a decimal text input with up/down buttons (and the
 * ArrowUp/ArrowDown keys), decimal places from the user settings, the price auto decimal
 * separator and an optional unit suffix. Validation lives in `validateNumber` / `NumberField`.
 */
export function NumberInput({
  value,
  onChange,
  kind = "generic",
  decimals: decimalsProp,
  min = 0,
  max = null,
  unit,
  autoDecimalSeparator: autoProp,
  groupClassName,
  className,
  disabled,
  readOnly,
  onBlur,
  onFocus,
  onKeyDown,
  ref,
  ...rest
}: NumberInputProps) {
  const settings = useNumberSettings(kind);
  const decimals = decimalsProp ?? settings.decimals;
  const autoDecimalSeparator = autoProp ?? settings.autoDecimalSeparator;

  const [text, setText] = useState(() => formatNumberText(value, decimals, kind));
  const [shown, setShown] = useState<number | null>(value);
  // A new value from outside (reset, another field) replaces the text; our own echoes do not.
  if (!sameNumber(value, shown)) {
    setShown(value);
    if (!sameNumber(value, parseNumberText(text))) {
      setText(formatNumberText(value, decimals, kind));
    }
  }

  const emit = (next: number | null, nextText: string) => {
    setText(nextText);
    setShown(next);
    if (!sameNumber(next, value)) {
      onChange(next);
    }
  };

  const step = (direction: 1 | -1) => {
    if (disabled || readOnly) return;
    const next = stepValue(parseNumberText(text), direction);
    emit(next, formatNumberText(next, decimals, kind));
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    let next = parseNumberText(text);
    if (kind === "price" && autoDecimalSeparator) {
      next = applyAutoDecimalSeparator(text, decimals) ?? next;
    }
    if (next !== null && !Number.isNaN(next) && hasAtMostDecimals(next, decimals)) {
      emit(next, formatNumberText(next, decimals, kind));
    } else {
      emit(next, text);
    }
    onBlur?.(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      step(event.key === "ArrowUp" ? 1 : -1);
    }
  };

  const current = parseNumberText(text);

  return (
    // FIX-008 A1e: a disabled field dims only its value (the input's own `disabled:` style), so
    // the unit label keeps its readable muted colour.
    <InputGroup
      className={cn(DISABLED_GROUP_UNDIMMED, groupClassName)}
      data-disabled={disabled ? "true" : undefined}
    >
      <InputGroupInput
        {...rest}
        ref={ref}
        type="text"
        inputMode={decimals > 0 ? "decimal" : "numeric"}
        role="spinbutton"
        autoComplete="off"
        aria-valuemin={min}
        aria-valuemax={max ?? undefined}
        aria-valuenow={current !== null && Number.isFinite(current) ? current : undefined}
        data-decimals={decimals}
        disabled={disabled}
        readOnly={readOnly}
        className={cn("tabular-nums", className)}
        value={text}
        onFocus={onFocus}
        onChange={(event) => {
          const nextText = event.target.value;
          emit(parseNumberText(nextText), nextText);
        }}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
      {unit ? (
        <InputGroupAddon
          align="inline-end"
          className="group-data-[disabled=true]/input-group:opacity-100"
        >
          <InputGroupText data-slot="number-input-unit">{unit}</InputGroupText>
        </InputGroupAddon>
      ) : null}
      <InputGroupAddon align="inline-end" className="gap-0.5">
        {/* Not in the tab order, like legacy: the keyboard uses ArrowUp/ArrowDown. */}
        <InputGroupButton
          size="icon-xs"
          className="max-md:size-8"
          tabIndex={-1}
          aria-label="Increase"
          disabled={disabled || readOnly}
          onClick={() => step(1)}
        >
          <ArrowUp />
        </InputGroupButton>
        <InputGroupButton
          size="icon-xs"
          className="max-md:size-8"
          tabIndex={-1}
          aria-label="Decrease"
          disabled={disabled || readOnly}
          onClick={() => step(-1)}
        >
          <ArrowDown />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
