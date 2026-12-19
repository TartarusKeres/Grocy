// Owner WP: ADD-001
"use client";

/**
 * The action panel of the quick scan page: a compact product card and only the fields the mode
 * needs, prefilled by `prefillPanel`. Enter in any field books; Esc is handled by the page.
 */
import type { ReactNode } from "react";

import { DatePicker } from "@/components/grocy/date-picker";
import { NumberInput } from "@/components/grocy/number-input";
import type { QuOption } from "@/components/grocy/product-amount-picker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { NEVER_OVERDUE } from "@/features/purchase/logic";
import { fileUrl } from "@/lib/files";
import { formatQuantityAmount, type FormatOptions } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { PanelField, ScanMode } from "../logic";
import { isTare, productOf, type PanelSource, type PanelValues } from "../panel";
import type { ScanFlags, ScanLocation, ScanNamed } from "../types";

export interface ActionPanelProps {
  readonly mode: ScanMode;
  readonly source: PanelSource;
  readonly values: PanelValues;
  readonly onChange: (patch: Partial<PanelValues>) => void;
  readonly options: readonly QuOption[];
  readonly flags: ScanFlags;
  readonly locations: readonly ScanLocation[];
  readonly shoppingLocations: readonly ScanNamed[];
  readonly formatOptions: FormatOptions;
  /** The field marked invalid (auto-book fallback or refusal). */
  readonly invalid: PanelField | null;
  /** Inline error (server message, not in stock, …). */
  readonly error: string | null;
  readonly busy: boolean;
  readonly onBook: () => void;
  /** Consume: "Mark as opened"; null hides it. */
  readonly onOpen: (() => void) | null;
  /** Consume of a product not in stock: switch to Purchase keeping the product. */
  readonly onPurchaseInstead: (() => void) | null;
  readonly onClose: () => void;
}

const NONE = "__none__";

function Field({
  id,
  label,
  children,
  className,
}: {
  id: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function IdSelect({
  id,
  value,
  onChange,
  options,
  invalid,
  allowEmpty,
  label,
}: {
  id: string;
  label?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  options: readonly { value: number; label: string }[];
  invalid?: boolean;
  allowEmpty?: boolean;
}) {
  return (
    <Select
      value={value === null ? NONE : String(value)}
      onValueChange={(v) => onChange(v === NONE ? null : Number(v))}
    >
      <SelectTrigger
        id={id}
        className="w-full"
        aria-label={label}
        aria-invalid={invalid || undefined}
      >
        <SelectValue placeholder="" />
      </SelectTrigger>
      <SelectContent>
        {allowEmpty || value === null ? <SelectItem value={NONE}>&nbsp;</SelectItem> : null}
        {options.map((o) => (
          <SelectItem key={o.value} value={String(o.value)}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Name, picture, stock amount (per location) and next due date. */
function CompactProductCard({
  source,
  formatOptions,
}: {
  source: PanelSource;
  formatOptions: FormatOptions;
}) {
  const { details, stockLocations } = source;
  const p = productOf(details);
  const unit = details.quantity_unit_stock;
  const amount = Number(details.stock_amount ?? 0);
  const unitName = (n: number) =>
    n === 1 ? String(unit?.name ?? "") : String(unit?.name_plural || unit?.name || "");
  const picture = p.picture_file_name
    ? fileUrl("productpictures", String(p.picture_file_name), { picture: { width: 160 } })
    : null;
  return (
    <div className="flex gap-3" data-testid="scan-product-card">
      {picture ? (
        // eslint-disable-next-line @next/next/no-img-element -- the API serves the downscaled copy
        <img src={picture} alt="" className="size-16 shrink-0 rounded-md object-cover" />
      ) : null}
      <div className="min-w-0 text-sm">
        <p className="text-base font-semibold" data-testid="scan-product-name">
          {String(p.name ?? "")}
        </p>
        <p>
          Stock amount:{" "}
          <span data-testid="scan-stock-amount">{formatQuantityAmount(amount, formatOptions)}</span>{" "}
          {unitName(amount)}
        </p>
        {stockLocations.length > 0 ? (
          <p className="text-muted-foreground">
            {stockLocations
              .map(
                (l) =>
                  `${l.location_name}: ${formatQuantityAmount(Number(l.amount) || 0, formatOptions)}`,
              )
              .join(" · ")}
          </p>
        ) : null}
        {details.next_due_date ? (
          <p className="text-muted-foreground">
            Next due date: {String(details.next_due_date).slice(0, 10)}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ActionPanel({
  mode,
  source,
  values,
  onChange,
  options,
  flags,
  locations,
  shoppingLocations,
  formatOptions,
  invalid,
  error,
  busy,
  onBook,
  onOpen,
  onPurchaseInstead,
  onClose,
}: ActionPanelProps) {
  const tare = isTare(source.details);
  const stockAmount = Number(source.details.stock_amount ?? 0);
  const allLocations = locations.map((l) => ({ value: l.id, label: l.name }));
  const stockLocationOptions = source.stockLocations
    .filter((l, i, rows) => rows.findIndex((r) => r.location_id === l.location_id) === i)
    .map((l) => ({ value: Number(l.location_id), label: l.location_name }));
  const unitSelectOptions = options.map((o) => ({ value: o.id, label: o.name }));
  const mark = (field: PanelField) => invalid === field;
  const showAddFields = mode === "purchase" || (values.new_amount ?? 0) > stockAmount;

  const amountField = (
    <Field id="scan-amount" label={tare ? "Amount (gross weight)" : "Amount"}>
      <div className="flex gap-2">
        <NumberInput
          id="scan-amount"
          kind="amount"
          value={values.amount}
          onChange={(amount) => onChange({ amount })}
          aria-invalid={mark("amount") || undefined}
          groupClassName="min-w-0 flex-1"
        />
        {unitSelectOptions.length > 1 && !tare ? (
          <div className="w-36">
            <IdSelect
              id="scan-qu"
              label="Quantity unit"
              value={values.qu_id}
              onChange={(qu_id) => onChange({ qu_id })}
              options={unitSelectOptions}
            />
          </div>
        ) : (
          <span className="self-center text-sm text-muted-foreground">
            {options.find((o) => o.id === values.qu_id)?.namePlural ?? ""}
          </span>
        )}
      </div>
    </Field>
  );

  const dueField = flags.bestBeforeTracking && showAddFields && (
    <Field id="scan-best_before_date" label="Due date">
      <DatePicker
        id="scan-best_before_date"
        value={values.best_before_date}
        onChange={(best_before_date) => onChange({ best_before_date })}
        shortcut={{ value: NEVER_OVERDUE, label: "Never overdue" }}
        aria-invalid={mark("best_before_date") || undefined}
      />
    </Field>
  );

  const priceFields = flags.priceTracking && showAddFields && (
    <>
      <Field id="scan-price" label="Price">
        <NumberInput
          id="scan-price"
          kind="price"
          value={values.price}
          onChange={(price) => onChange({ price })}
        />
      </Field>
      {mode === "purchase" ? (
        <div
          data-slot="toggle-row"
          className="flex items-center gap-2 self-end pb-2 max-md:min-h-10"
        >
          <Switch
            id="scan-total-price"
            checked={values.price_type === "total-price"}
            onCheckedChange={(on) => onChange({ price_type: on ? "total-price" : "unit-price" })}
          />
          <Label htmlFor="scan-total-price" className="font-normal">
            Total price
          </Label>
        </div>
      ) : null}
      <Field id="scan-store" label="Store">
        <IdSelect
          id="scan-store"
          value={values.shopping_location_id}
          onChange={(shopping_location_id) => onChange({ shopping_location_id })}
          options={shoppingLocations.map((s) => ({ value: s.id, label: s.name }))}
          allowEmpty
        />
      </Field>
    </>
  );

  return (
    <section
      aria-label="Action panel"
      data-testid="scan-panel"
      className="grid gap-3 rounded-lg border p-3"
    >
      <CompactProductCard source={source} formatOptions={formatOptions} />
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          onBook();
        }}
      >
        {mode === "inventory" ? (
          <Field id="scan-new_amount" label="New stock amount" className="sm:col-span-2">
            <NumberInput
              id="scan-new_amount"
              kind="amount"
              min={0}
              value={values.new_amount}
              onChange={(new_amount) => onChange({ new_amount })}
              unit={String(source.details.quantity_unit_stock?.name_plural ?? "")}
              aria-invalid={mark("new_amount") || undefined}
            />
          </Field>
        ) : (
          amountField
        )}

        {flags.locationTracking && (mode === "purchase" || mode === "inventory") ? (
          <Field id="scan-location_id" label="Location">
            <IdSelect
              id="scan-location_id"
              value={values.location_id}
              onChange={(location_id) => onChange({ location_id })}
              options={allLocations}
            />
          </Field>
        ) : null}
        {flags.locationTracking && (mode === "consume" || mode === "transfer") ? (
          <Field id="scan-location_id" label={mode === "transfer" ? "From location" : "Location"}>
            <IdSelect
              id="scan-location_id"
              value={values.location_id}
              onChange={(location_id) => onChange({ location_id })}
              options={stockLocationOptions}
              invalid={mark("location_id")}
            />
          </Field>
        ) : null}
        {mode === "transfer" ? (
          <Field id="scan-location_id_to" label="To location">
            <IdSelect
              id="scan-location_id_to"
              value={values.location_id_to}
              onChange={(location_id_to) => onChange({ location_id_to })}
              options={allLocations.filter((l) => l.value !== values.location_id)}
              invalid={mark("location_id_to")}
            />
          </Field>
        ) : null}
        {mode === "consume" ? (
          <div
            data-slot="toggle-row"
            className="flex items-center gap-2 self-end pb-2 max-md:min-h-10"
          >
            <Switch
              id="scan-spoiled"
              checked={values.spoiled}
              onCheckedChange={(spoiled) => onChange({ spoiled })}
            />
            <Label htmlFor="scan-spoiled" className="font-normal">
              Spoiled
            </Label>
          </div>
        ) : null}
        {mode === "purchase" || mode === "inventory" ? (
          <>
            {dueField}
            {priceFields}
          </>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="text-sm text-destructive sm:col-span-2"
            data-testid="scan-error"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-3 max-md:border-t max-md:bg-background max-md:px-3 max-md:py-2 sm:col-span-2">
          <Button type="submit" id="scan-book" disabled={busy} aria-keyshortcuts="Enter">
            Book
          </Button>
          {onOpen ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              aria-keyshortcuts="O"
              onClick={onOpen}
            >
              Mark as opened
            </Button>
          ) : null}
          {onPurchaseInstead ? (
            <Button
              type="button"
              variant="outline"
              aria-keyshortcuts="Alt+1"
              onClick={onPurchaseInstead}
            >
              Purchase instead
            </Button>
          ) : null}
          <Button type="button" variant="ghost" aria-keyshortcuts="Escape" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </section>
  );
}
