"use client";
// Owner WP: P5-11
// Legacy: views/stockreportspendings.blade.php, public/viewjs/stockreportspendings.js
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";

import { DoughnutChart } from "@/components/grocy/charts";
import { DataTable, type DataTableColumn } from "@/components/grocy/data-table";
import { DatePicker } from "@/components/grocy/date-picker";
import { FilterBar, PageHeader, SelectFilter } from "@/components/grocy/page-templates";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/format";

import { dateRangePresets } from "../date-ranges";
import type { SpendingsData, SpendingsGroupBy, SpendingsRow } from "../types";

const GROUP_BY_BUTTONS: readonly { value: SpendingsGroupBy; label: string }[] = [
  { value: "product", label: "Product" },
  { value: "productgroup", label: "Product group" },
  { value: "store", label: "Store" },
];

const UNGROUPED = <span className="font-light italic">Ungrouped</span>;

export function SpendingsReport({ data }: { readonly data: SpendingsData }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fromId = useId();
  const toId = useId();
  const [start, setStart] = useState(data.startDate);
  const [end, setEnd] = useState(data.endDate);
  const byProduct = data.groupBy === "product";
  const currency = (value: number) => formatCurrency(value, data.formatOptions);

  /** Every control sets its query parameter and reloads the server-side report (legacy). */
  const navigate = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    // ADD-002: a filter change replaces the entry, so Back leaves the page.
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const presets = useMemo(() => dateRangePresets(data.today), [data.today]);
  const preset = presets.find((p) => p.start === data.startDate && p.end === data.endDate);
  const valid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

  const columns = useMemo<DataTableColumn<SpendingsRow>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessor: (row) => row.name ?? "",
        cell: (row) =>
          row.name === null && data.groupBy === "productgroup" ? UNGROUPED : row.name,
        mobilePriority: 1,
      },
      {
        id: "total",
        header: "Total",
        accessor: (row) => row.total,
        cell: (row) => formatCurrency(row.total, data.formatOptions),
        align: "end",
        mobilePriority: 2,
      },
      {
        id: "group_name",
        header: "Product group",
        accessor: (row) => row.group_name ?? "",
        cell: (row) => row.group_name ?? UNGROUPED,
        disabled: data.groupBy !== "product",
        mobilePriority: 3,
      },
    ],
    [data.groupBy, data.formatOptions],
  );

  const slices = useMemo(
    () =>
      data.rows.map((row) => ({
        label: row.name ?? (data.groupBy === "productgroup" ? "Ungrouped" : ""),
        value: row.total,
      })),
    [data.rows, data.groupBy],
  );
  const total = data.rows.reduce((sum, row) => sum + row.total, 0);

  return (
    <div className="grid min-w-0 gap-4">
      <PageHeader
        title="Stock report / Spendings"
        back={{ fallbackHref: "/stockoverview" }}
        actions={
          <div role="group" aria-label="Group by" className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Group by:</span>
            {GROUP_BY_BUTTONS.map((button) => (
              <Button
                key={button.value}
                type="button"
                variant={data.groupBy === button.value ? "default" : "outline"}
                aria-pressed={data.groupBy === button.value}
                onClick={() => navigate({ "group-by": button.value })}
              >
                {button.label}
              </Button>
            ))}
          </div>
        }
      />
      <FilterBar
        onClear={() => navigate({ start_date: null, end_date: null, "product-group": null })}
      >
        <SelectFilter
          label="Date range"
          allLabel="Custom range"
          value={preset?.label ?? ""}
          onChange={(label) => {
            const chosen = presets.find((p) => p.label === label);
            if (chosen) navigate({ start_date: chosen.start, end_date: chosen.end });
          }}
          options={presets.map((p) => ({ value: p.label, label: p.label }))}
        />
        <div className="grid w-full gap-1 sm:w-44">
          <Label htmlFor={fromId}>From</Label>
          <DatePicker id={fromId} value={start} onChange={setStart} />
        </div>
        <div className="grid w-full gap-1 sm:w-44">
          <Label htmlFor={toId}>To</Label>
          <DatePicker id={toId} value={end} onChange={setEnd} />
        </div>
        <Button
          type="button"
          size="lg"
          disabled={!valid(start) || !valid(end)}
          onClick={() => navigate({ start_date: start, end_date: end })}
        >
          Apply
        </Button>
        {byProduct ? (
          <SelectFilter
            label="Product group"
            value={data.selectedGroup}
            onChange={(value) => navigate({ "product-group": value === "" ? "all" : value })}
            options={[
              ...data.productGroups.map((g) => ({ value: String(g.id), label: g.name })),
              { value: "ungrouped", label: "Ungrouped" },
            ]}
          />
        ) : null}
      </FilterBar>
      <DoughnutChart
        label="Spendings chart"
        slices={slices}
        formatValue={currency}
        center={{ value: currency(total), caption: "Total" }}
      />
      <DataTable
        tableId="metrics-table"
        label="Spendings"
        data={data.rows}
        columns={columns}
        getRowId={(row) => row.key}
        maxHeight={null}
      />
    </div>
  );
}
