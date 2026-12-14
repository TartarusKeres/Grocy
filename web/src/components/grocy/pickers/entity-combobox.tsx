// Owner WP: P4-05
"use client";

import { ChevronDown, X } from "lucide-react";
import { useId, useMemo, useState, type ComponentProps, type KeyboardEvent, type Ref } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { filterOptions, optionForText, type PickerOption } from "./match";

export interface EntityComboboxProps extends Omit<
  ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "onBlur" | "ref" | "type" | "role"
> {
  /** The selected id, null when nothing is selected. */
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  options: readonly PickerOption[];
  ref?: Ref<HTMLInputElement>;
  /**
   * Called on blur with unmatched text before the default resolution (exact label match, else
   * clear). Return an id or null to decide, `undefined` to fall through. Used for grocycodes.
   */
  resolveText?: (text: string) => number | null | undefined;
  /** Accessible name of the clear button. */
  clearLabel?: string;
}

/**
 * Searchable single-select combobox (replaces legacy bootstrap-combobox): type to filter
 * (accent- and case-insensitive substring), arrows to move, Enter/Tab/click to pick, Escape to
 * close, a clear button. Unmatched text is cleared on blur, like legacy. Enter with the list
 * closed is left to `onKeyDown` (scanner flows: `focusNextField`).
 */
export function EntityCombobox({
  value,
  onChange,
  onBlur,
  options,
  ref,
  resolveText,
  clearLabel = "Clear",
  id: idProp,
  disabled,
  className,
  onKeyDown,
  onFocus,
  ...input
}: EntityComboboxProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const listId = `${id}-listbox`;
  const selected = useMemo(() => options.find((o) => o.id === value) ?? null, [options, value]);

  // `draft` is the typed text while editing; null shows the selected option's label.
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const text = draft ?? selected?.label ?? "";
  const visible = useMemo(() => filterOptions(options, draft ?? ""), [options, draft]);
  const activeOption = open ? visible[active] : undefined;

  function pick(option: PickerOption | null) {
    setDraft(null);
    setOpen(false);
    if ((option?.id ?? null) !== value) onChange(option?.id ?? null);
  }

  function resolveDraft() {
    if (draft === null) return;
    if (draft.trim() === "") return pick(null);
    const custom = resolveText?.(draft);
    if (custom !== undefined) return pick(options.find((o) => o.id === custom) ?? null);
    pick(optionForText(options, draft));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        e.preventDefault();
        if (!open) {
          setOpen(true);
          const index = visible.findIndex((o) => o.id === value);
          setActive(Math.max(index, 0));
          return;
        }
        const delta = e.key === "ArrowDown" ? 1 : -1;
        setActive((i) =>
          visible.length === 0 ? 0 : (i + delta + visible.length) % visible.length,
        );
        return;
      }
      case "Enter":
        if (open && activeOption) {
          e.preventDefault();
          pick(activeOption);
          return;
        }
        resolveDraft();
        break;
      case "Tab":
        if (open && activeOption && draft !== null) pick(activeOption);
        break;
      case "Escape":
        if (open || draft !== null) {
          e.preventDefault();
          setOpen(false);
          setDraft(null);
          return;
        }
        break;
    }
    onKeyDown?.(e);
  }

  return (
    <div className={cn("relative", className)} data-slot="entity-combobox">
      <Input
        {...input}
        ref={ref}
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeOption ? `${listId}-${activeOption.id}` : undefined}
        disabled={disabled}
        value={text}
        className="pr-14 max-md:pr-[4.5rem]"
        onChange={(e) => {
          setDraft(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={handleKeyDown}
        onFocus={onFocus}
        onBlur={() => {
          resolveDraft();
          setOpen(false);
          onBlur?.();
        }}
      />
      <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
        {selected && !disabled ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label={clearLabel}
            className="inline-flex items-center justify-center rounded p-0.5 text-muted-foreground hover:text-foreground max-md:size-8"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(null)}
          >
            <X className="size-3.5" aria-hidden />
          </button>
        ) : null}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          disabled={disabled}
          className="inline-flex items-center justify-center rounded p-0.5 text-muted-foreground hover:text-foreground max-md:size-8"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setOpen((o) => !o);
            setActive(
              Math.max(
                visible.findIndex((o) => o.id === value),
                0,
              ),
            );
          }}
        >
          <ChevronDown className="size-4" aria-hidden />
        </button>
      </div>
      <ul
        id={listId}
        role="listbox"
        hidden={!open}
        className="absolute top-full right-0 left-0 z-50 mt-1 max-h-60 overflow-auto rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-md"
      >
        {open && visible.length === 0 ? (
          <li className="px-2 py-1.5 text-muted-foreground">No matches</li>
        ) : null}
        {open
          ? visible.map((option, index) => (
              <li
                key={option.id}
                id={`${listId}-${option.id}`}
                role="option"
                aria-selected={option.id === value}
                data-active={index === active || undefined}
                className="cursor-pointer rounded-md px-2 py-1.5 aria-selected:font-medium data-active:bg-accent data-active:text-accent-foreground"
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => pick(option)}
              >
                {option.label}
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}
