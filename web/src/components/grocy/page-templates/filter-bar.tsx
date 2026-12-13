"use client";
// Owner WP: P4-11
/**
 * Filter bar of list, overview and journal pages: legacy `#search`, the select filters, the
 * "Show disabled" checkbox and the "Clear filter" button, as labelled controls in one wrapping row.
 * Filters are plain controlled inputs: the page filters `data` before handing it to the DataTable;
 * only the text search goes through the DataTable's `search` prop.
 */
import { SearchIcon, XIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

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
  readonly className?: string;
}

export function FilterBar({ children, onClear, label = "Filters", className }: FilterBarProps) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="filter-bar"
      className={cn("flex flex-wrap items-end gap-x-4 gap-y-3", className)}
    >
      {children}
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
    <div className="grid w-full gap-1 sm:w-64">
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
          className="h-9 pl-8"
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
        <SelectTrigger id={id} className="h-9 w-full">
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
    <div className="flex h-9 items-center gap-2">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  );
}
