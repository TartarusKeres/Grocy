"use client";
// Owner WP: P5-04
/**
 * "QU conversions resolved" (legacy `quantityunitconversionsresolved`): read-only table of the
 * resolved conversions of a product (`?product=`) or the default ones, with a Quantity unit filter
 * that matches either the From or the To unit.
 */
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import { useNumberSettings } from "@/components/grocy/number-input";
import { FilterBar, ListPage, SelectFilter } from "@/components/grocy/page-templates";
import { DEFAULT_FORMAT_OPTIONS, formatQuantityAmount } from "@/lib/format";

import type { ProductRef, QuantityUnitRow, ResolvedConversionRow } from "../types";

import { conversionSentence } from "./qu-conversion-form";

export interface QuConversionsResolvedProps {
  readonly product: ProductRef | null;
  /** Active quantity units, ordered by name. */
  readonly units: readonly QuantityUnitRow[];
  readonly rows: readonly ResolvedConversionRow[];
}

const SORT: readonly DataTableSort[] = [{ id: "from", desc: false }];

export function QuConversionsResolved({ product, units, rows }: QuConversionsResolvedProps) {
  const { decimals } = useNumberSettings("amount");
  const [unitFilter, setUnitFilter] = useState("");
  const byId = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const columns = useMemo<DataTableColumn<ResolvedConversionRow>[]>(() => {
    const unitName = (id: number | null) => (id === null ? "" : (byId.get(id)?.name ?? ""));
    return [
      {
        id: "from",
        header: "Quantity unit from",
        accessor: (row) => unitName(row.from_qu_id),
        mobilePriority: 1,
      },
      {
        id: "to",
        header: "Quantity unit to",
        accessor: (row) => unitName(row.to_qu_id),
        mobilePriority: 2,
      },
      {
        id: "factor",
        header: "Factor",
        accessor: (row) => row.factor,
        cell: (row) =>
          formatQuantityAmount(row.factor, {
            ...DEFAULT_FORMAT_OPTIONS,
            decimalPlacesAmounts: decimals,
          }),
        mobilePriority: 3,
      },
      {
        id: "sentence",
        header: "Conversion",
        headerHidden: true,
        sortable: false,
        accessor: (row) => {
          const from = row.from_qu_id === null ? undefined : byId.get(row.from_qu_id);
          const to = row.to_qu_id === null ? undefined : byId.get(row.to_qu_id);
          return from && to && row.factor !== null
            ? conversionSentence(from, to, row.factor, decimals)
            : "";
        },
        cellClassName: "italic",
        mobilePriority: 3,
      },
    ];
  }, [byId, decimals]);
  const data = useMemo(() => {
    if (unitFilter === "") return [...rows];
    const id = Number(unitFilter);
    return rows.filter((row) => row.from_qu_id === id || row.to_qu_id === id);
  }, [rows, unitFilter]);
  const options = useMemo(
    () => units.map((u) => ({ value: String(u.id), label: u.name })),
    [units],
  );
  return (
    <ListPage
      title="QU conversions resolved"
      description={product ? `Product ${product.name}` : undefined}
      back={{ fallbackHref: product ? `/product/${product.id}` : "/quantityunits" }}
      filters={
        <FilterBar onClear={unitFilter ? () => setUnitFilter("") : undefined}>
          <SelectFilter
            label="Quantity unit"
            value={unitFilter}
            onChange={setUnitFilter}
            options={options}
          />
        </FilterBar>
      }
    >
      <DataTable
        tableId="qu-conversions-resolved-table"
        label="QU conversions resolved"
        data={data}
        columns={columns}
        getRowId={(row) => String(row.id)}
        defaultSort={SORT}
      />
    </ListPage>
  );
}
