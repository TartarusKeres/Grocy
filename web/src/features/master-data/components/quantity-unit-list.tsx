"use client";
// Owner WP: P5-04
/**
 * Quantity units list (legacy `quantityunits` view). Unlike the other master data lists, Add and
 * Edit go to the edit page (`/quantityunit/new`, `/quantityunit/{id}`), not a dialog.
 */
import type { DataTableColumn } from "@/components/grocy/data-table";

import type { QuantityUnitRow } from "../types";

import { MasterDataList } from "./master-data-list";

const COLUMNS: readonly DataTableColumn<QuantityUnitRow>[] = [
  { id: "name", header: "Name", accessor: (row) => row.name, mobilePriority: 1 },
  {
    id: "description",
    header: "Description",
    accessor: (row) => row.description ?? "",
    mobilePriority: 2,
  },
];

const editHref = (row: QuantityUnitRow | null) => `/quantityunit/${row ? row.id : "new"}`;

export interface QuantityUnitListProps {
  readonly rows: readonly QuantityUnitRow[];
  readonly includeDisabled: boolean;
}

export function QuantityUnitList({ rows, includeDisabled }: QuantityUnitListProps) {
  return (
    <MasterDataList<QuantityUnitRow>
      title="Quantity units"
      tableId="quantityunits-table"
      entity="quantity_units"
      rows={rows}
      columns={COLUMNS}
      includeDisabled={includeDisabled}
      deleteConfirm='Are you sure you want to delete quantity unit "%s"?'
      emptyTitle="No quantity units yet"
      editHref={editHref}
    />
  );
}
