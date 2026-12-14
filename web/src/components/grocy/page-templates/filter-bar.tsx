"use client";
// Owner WP: P4-11
/**
 * Filter bar of list, overview and journal pages: legacy `#search`, the select filters, the
 * "Show disabled" checkbox and the "Clear filter" button, as labelled controls in one wrapping row.
 * Filters are plain controlled inputs: the page filters `data` before handing it to the DataTable;
 * only the text search goes through the DataTable's `search` prop.
 */
import { ListFilterIcon, SearchIcon, XIcon } from "lucide-react";
import {
  Children,
  Fragment,
  isValidElement,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export interface FilterBarProps {
  readonly children: ReactNode;
  /** Shows the legacy "Clear filter" button. */
  readonly onClear?: () => void;
  /** Accessible name of the filter region. Default "Filters". */
  readonly label?: string;
  /**
   * Number of active filters shown on the phone "Filter" button. Default: counted from the
   * direct `SelectFilter` (value set) and `SwitchFilter` (on) children; pass it when other
   * controls (date pickers …) filter too.
   */
  readonly activeCount?: number;
  readonly className?: string;
}

function flatChildren(children: ReactNode): ReactElement[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [];
    return child.type === Fragment ? flatChildren(child.props.children) : [child];
  });
}

/** Active filters among the direct children (see `FilterBarProps.activeCount`). */
export function countActiveFilters(children: ReactNode): number {
  let count = 0;
  for (const child of flatChildren(children)) {
    if (child.type === SelectFilter && (child.props as SelectFilterProps).value !== "") count++;
    if (child.type === SwitchFilter && (child.props as SwitchFilterProps).checked) count++;
  }
  return count;
}

/**
 * Below `md` (FIX-009 U2) only the search stays visible; the other filters and "Clear filter"
 * fold behind a "Filter" button with the number of active filters (legacy: the filter toggle of
 * small screens), so the data starts on the first screen. From `md` up everything shows in one
 * wrapping row and the button is hidden.
 */
export function FilterBar({
  children,
  onClear,
  label = "Filters",
  activeCount,
  className,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  // A bar with only a search has nothing to fold ("Clear filter" then stays visible).
  const foldable = flatChildren(children).some((child) => child.type !== SearchFilter);
  const active = activeCount ?? countActiveFilters(children);
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="filter-bar"
      data-expanded={expanded}
      className={cn(
        "flex flex-wrap items-end gap-x-4 gap-y-3",
        // Folded on phones: hide everything but the search and the toggle.
        foldable &&
          "max-md:data-[expanded=false]:[&>:not([data-filter=search],[data-slot=filter-toggle])]:hidden",
        className,
      )}
    >
      {children}
      {foldable ? (
        <Button
          type="button"
          variant="outline"
          data-slot="filter-toggle"
          aria-expanded={expanded}
          className="md:hidden"
          onClick={() => setExpanded((value) => !value)}
        >
          <ListFilterIcon aria-hidden="true" />
          Filter
          {active > 0 ? " " : null}
          {active > 0 ? (
            <span className="rounded-full bg-primary px-1.5 text-xs leading-5 font-medium text-primary-foreground tabular-nums">
              {active} <span className="sr-only">active</span>
            </span>
          ) : null}
        </Button>
      ) : null}
      {onClear ? (
        <Button type="button" variant="ghost" size="lg" onClick={onClear}>
          <XIcon aria-hidden="true" />
          Clear filter
        </Button>
      ) : null}
    </div>
  );
}

export interface SearchFilterProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Default "Search" (legacy placeholder and label). */
  readonly label?: string;
  readonly autoFocus?: boolean;
}

/** Text search; pass its value to `DataTable search`. */
export function SearchFilter({ value, onChange, label = "Search", autoFocus }: SearchFilterProps) {
  const id = useId();
  return (
    // Phones: shares its row with the FilterBar's "Filter" button.
    <div data-filter="search" className="grid min-w-0 flex-1 basis-40 gap-1 sm:w-64 sm:flex-none">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id={id}
          type="search"
          value={value}
          autoFocus={autoFocus}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 pl-8 max-md:h-10"
        />
      </div>
    </div>
  );
}

export interface SelectFilterOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectFilterProps {
  readonly label: string;
  /** `""` = the "All" option. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly options: readonly SelectFilterOption[];
  /** Label of the "no filter" option. Default "All". */
  readonly allLabel?: string;
}

const ALL = "__all__";

/** Legacy filter dropdown ("Location", "Product group", "Status" …) with an "All" entry. */
export function SelectFilter({
  label,
  value,
  onChange,
  options,
  allLabel = "All",
}: SelectFilterProps) {
  const id = useId();
  return (
    <div className="grid w-full gap-1 sm:w-52">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value === "" ? ALL : value}
        onValueChange={(next) => onChange(next === ALL ? "" : next)}
      >
        <SelectTrigger id={id} className="h-9 w-full max-md:h-10">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export interface SwitchFilterProps {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}

/** Boolean filter such as the legacy "Show disabled" checkbox. */
export function SwitchFilter({ label, checked, onChange }: SwitchFilterProps) {
  const id = useId();
  return (
    <div data-slot="toggle-row" className="flex h-9 items-center gap-2 max-md:h-10">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  );
}
