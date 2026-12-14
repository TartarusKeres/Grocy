// Owner WP: P4-04
"use client";

import { ChevronDown, X } from "lucide-react";
import { useId, useMemo, useState, type ComponentProps, type KeyboardEvent, type Ref } from "react";

import { filterOptions, type PickerOption } from "@/components/grocy/pickers";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type CommitTrigger = "enter" | "blur";

export interface ProductComboboxProps extends Omit<
  ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "onBlur" | "ref" | "type" | "role"
> {
  /** The selected product id, null when none. */
  value: number | null;
  options: readonly PickerOption[];
  /** Typed text not yet resolved; null shows the selected option's label. Controlled. */
  draft: string | null;
  onDraftChange: (draft: string | null) => void;
  /** An option was picked from the list (or cleared with the clear button). */
  onPick: (id: number | null) => void;
  /**
   * The typed text is committed (Enter, or blur/Tab without a list pick): resolve it to a product
   * or start a workflow. Called with the draft text only.
   */
  onCommit: (text: string, trigger: CommitTrigger) => void;
  /**
   * True when Enter/Tab should commit the text even though the list has an active option (a full
   * barcode or grocycode was scanned: the scanner's Enter must not pick a filtered option).
   */
  commitFirst?: (text: string) => boolean;
  onBlur?: () => void;
  ref?: Ref<HTMLInputElement>;
  clearLabel?: string;
}

/**
 * The product picker's input: a searchable combobox (names and barcodes, accent- and
 * case-insensitive) whose unmatched text is kept and committed to the picker on Enter or blur,
 * like legacy's `clearIfNoMatch: false` combobox with Enter behaving like Tab.
 */
export function ProductCombobox({
  value,
  options,
  draft,
  onDraftChange,
  onPick,
  onCommit,
  commitFirst,
  onBlur,
  ref,
  clearLabel = "Clear",
  id: idProp,
  disabled,
  className,
  onKeyDown,
  ...input
}: ProductComboboxProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const listId = `${id}-listbox`;
  const selected = useMemo(() => options.find((o) => o.id === value) ?? null, [options, value]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const text = draft ?? selected?.label ?? "";
  const visible = useMemo(() => filterOptions(options, draft ?? ""), [options, draft]);
  const activeOption = open ? visible[active] : undefined;

  function pick(option: PickerOption | null) {
    setOpen(false);
    onDraftChange(null);
    onPick(option?.id ?? null);
  }

  function commit(trigger: CommitTrigger) {
    setOpen(false);
    if (draft !== null) onCommit(draft, trigger);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const codeFirst = draft !== null && (commitFirst?.(draft) ?? false);
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        e.preventDefault();
        if (!open) {
          setOpen(true);
          setActive(
            Math.max(
              visible.findIndex((o) => o.id === value),
              0,
            ),
          );
          return;
        }
        const delta = e.key === "ArrowDown" ? 1 : -1;
        setActive((i) =>
          visible.length === 0 ? 0 : (i + delta + visible.length) % visible.length,
        );
        return;
      }
      case "Enter":
        if (open && activeOption && !codeFirst) {
          e.preventDefault();
          pick(activeOption);
          return;
        }
        if (draft !== null) {
          e.preventDefault();
          commit("enter");
          return;
        }
        break;
      case "Tab":
        if (open && activeOption && draft !== null && !codeFirst) pick(activeOption);
        break;
      case "Escape":
        if (open || draft !== null) {
          e.preventDefault();
          setOpen(false);
          onDraftChange(null);
          return;
        }
        break;
    }
    onKeyDown?.(e);
  }

  return (
    <div className={cn("relative min-w-0 flex-1", className)} data-slot="product-combobox">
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
          onDraftChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          commit("blur");
          onBlur?.();
        }}
      />
      <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
        {(selected || draft) && !disabled ? (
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
