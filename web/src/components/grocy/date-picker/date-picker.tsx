// Owner WP: P4-03
"use client";

import { CalendarIcon } from "lucide-react";
import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from "react";

import { focusNextField } from "@/components/grocy/form/focus";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { formatTimeago } from "@/lib/format";

import {
  DATE_FORMAT,
  NEVER_DATETIME,
  applyArrowKey,
  applyTypedShorthand,
  formatValue,
  isArrowKey,
  isEarlierThan,
  parseLoose,
  parseStrict,
  type DatePickerFormat,
} from "./date-shortcuts";
import { useCalendarSettings } from "./use-calendar-settings";

const systemNow = () => new Date();

/** Legacy `shortcutValue` + `shortcutLabel` (e.g. "Never overdue" = `2999-12-31`). */
export interface DatePickerShortcut {
  readonly value: string;
  readonly label: ReactNode;
}

/** Legacy `earlierThanInfoLimit` + `earlierThanInfoText`. */
export interface DatePickerEarlierThan {
  /** `YYYY-MM-DD[ HH:mm:ss]`; usually today. */
  readonly limit: string;
  readonly text: ReactNode;
}

export interface DatePickerProps extends Omit<
  ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "type" | "ref" | "inputMode"
> {
  /** The text in the input (legacy value format, `""` when empty). */
  value: string;
  onChange: (value: string) => void;
  /** Legacy `format`: date (`YYYY-MM-DD`, default) or date and time (`YYYY-MM-DD HH:mm:ss`). */
  format?: DatePickerFormat;
  /** Legacy `limitEndToNow`: the calendar disables later days and "Today" is hidden. */
  limitEndToNow?: boolean;
  /** Legacy `nextInputSelector`: where focus goes after a shorthand. Default: the next form field. */
  onFocusNext?: (input: HTMLInputElement) => void;
  /** "Never overdue"-style checkbox under the input. */
  shortcut?: DatePickerShortcut;
  /** Info shown while the value lies before `limit` ("The given date is earlier than today…"). */
  earlierThan?: DatePickerEarlierThan;
  /** Legacy `activateNumberPad`: numeric keypad on mobile (`inputmode="numeric"`). */
  numberPad?: boolean;
  /** Clock for shorthands and limits (tests). */
  now?: () => Date;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Port of the legacy date/time picker (`components/datetimepicker.blade.php` + its view JS):
 * a text input with Grocy's keyboard shorthands, a calendar popover, the optional shortcut
 * checkbox and the earlier-than info. Label and relative-time hint: `DateField` / `DateTimeago`.
 */
export function DatePicker({
  value,
  onChange,
  format = DATE_FORMAT,
  limitEndToNow = false,
  onFocusNext,
  shortcut,
  earlierThan,
  numberPad = false,
  now = systemNow,
  ref,
  id: idProp,
  disabled,
  readOnly,
  onKeyDown,
  className,
  ...input
}: DatePickerProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current!, []);
  const [open, setOpen] = useState(false);
  const calendar = useCalendarSettings();

  const shortcutChecked = shortcut !== undefined && value === shortcut.value;
  const focusNext = () => {
    const el = inputRef.current;
    if (!el) return;
    if (onFocusNext) onFocusNext(el);
    else focusNextField(el);
  };

  const apply = (next: string, moveFocus: boolean) => {
    onChange(next);
    // Runs before React re-renders, so a newly read-only input still finds its next field.
    if (moveFocus) focusNext();
  };

  const handleText = (text: string) => {
    const step = applyTypedShorthand(text, format, now());
    if (step) apply(step.value, step.focusNext);
    else onChange(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !isArrowKey(e.key)) return;
    if (readOnly || shortcutChecked) return;
    const step = applyArrowKey(value, e.key, e.shiftKey, format, now());
    if (!step) return;
    e.preventDefault();
    setOpen(false);
    apply(step.value, step.focusNext);
  };

  const handleShortcut = (checked: boolean) => {
    if (!shortcut) return;
    if (checked) {
      apply(shortcut.value, true);
    } else {
      onChange("");
      inputRef.current?.focus();
    }
  };

  const current = parseStrict(value, format);
  const maxDate = limitEndToNow ? now() : parseLoose(NEVER_DATETIME)!;
  const pick = (day: Date | undefined) => {
    if (!day) return;
    const time = current ?? now();
    const picked = new Date(day);
    picked.setHours(time.getHours(), time.getMinutes(), time.getSeconds(), 0);
    onChange(formatValue(picked, format));
    if (format === DATE_FORMAT) setOpen(false);
  };
  const setTime = (time: string) => {
    const [h = 0, m = 0, s = 0] = time.split(":").map(Number);
    const date = new Date(current ?? now());
    date.setHours(h, m, s, 0);
    onChange(formatValue(date, format));
  };

  const showEarlier = earlierThan !== undefined && isEarlierThan(value, format, earlierThan.limit);
  const locked = readOnly || shortcutChecked;

  return (
    <div className="flex flex-col gap-1.5" data-slot="date-picker">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <InputGroup>
            <InputGroupInput
              {...input}
              id={id}
              ref={inputRef}
              type="text"
              autoComplete="off"
              inputMode={numberPad ? "numeric" : undefined}
              disabled={disabled}
              readOnly={locked}
              value={value}
              onChange={(e) => handleText(e.target.value)}
              onKeyDown={handleKeyDown}
              className={className}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                tabIndex={-1}
                aria-label="Show calendar"
                aria-expanded={open}
                aria-controls={open ? `${id}-calendar` : undefined}
                disabled={disabled || locked}
                onClick={() => setOpen((o) => !o)}
              >
                <CalendarIcon />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </PopoverAnchor>
        <PopoverContent
          id={`${id}-calendar`}
          align="start"
          className="w-auto p-0"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
        >
          <Calendar
            mode="single"
            autoFocus
            selected={current ?? undefined}
            defaultMonth={current ?? now()}
            onSelect={pick}
            today={now()}
            weekStartsOn={calendar.firstDayOfWeek}
            showWeekNumber={calendar.showWeekNumbers}
            disabled={{ after: maxDate }}
            captionLayout="dropdown"
            startMonth={new Date(1900, 0)}
            endMonth={maxDate}
          />
          <div className="flex items-center gap-2 border-t p-2">
            {format !== DATE_FORMAT ? (
              <Input
                type="time"
                step={1}
                aria-label="Time"
                className="h-7 w-32"
                value={current ? formatValue(current, format).substring(11) : ""}
                onChange={(e) => setTime(e.target.value)}
              />
            ) : null}
            <div className="ml-auto flex gap-1">
              {!limitEndToNow ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onChange(formatValue(now(), format));
                    setOpen(false);
                  }}
                >
                  Today
                </Button>
              ) : null}
              <Button type="button" size="sm" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
      {showEarlier ? (
        <p className="text-sm text-sky-700 italic dark:text-sky-400" role="status">
          {earlierThan.text}
        </p>
      ) : null}
      {shortcut ? (
        <div className="flex items-center gap-2">
          <Checkbox
            id={`${id}-shortcut`}
            tabIndex={-1}
            checked={shortcutChecked}
            disabled={disabled || readOnly}
            onCheckedChange={(c) => handleShortcut(c === true)}
          />
          <Label htmlFor={`${id}-shortcut`} className="font-normal">
            {shortcut.label}
          </Label>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The relative-time hint next to the picker's label (legacy `<time class="timeago
 * timeago-contextual">`): "Today", "in 3 days", "2 months ago"; nothing for never/unknown dates.
 */
export function DateTimeago({ value, now = systemNow }: { value: string; now?: () => Date }) {
  const relative = formatTimeago(value, now()).relative;
  return (
    <time
      dateTime={relative ? value : undefined}
      className="text-xs font-normal text-muted-foreground"
      suppressHydrationWarning
    >
      {relative}
    </time>
  );
}
