"use client";
// Owner WP: P5-04
/**
 * Lists of locations, stores and product groups (legacy `locations`, `shoppinglocations`,
 * `productgroups` views). Add and Edit open the form in a dialog, like legacy.
 */
import Link from "next/link";

import type { DataTableColumn } from "@/components/grocy/data-table";
import { Button } from "@/components/ui/button";

import { SIMPLE_ENTITIES, type SimpleEntityKind } from "../entities";
import type { SimpleEntityRow } from "../types";

import { MasterDataList } from "./master-data-list";
import { SimpleEntityEditDialog } from "./simple-entity-form";

const BASE_COLUMNS: readonly DataTableColumn<SimpleEntityRow>[] = [
  { id: "name", header: "Name", accessor: (row) => row.name, mobilePriority: 1 },
  {
    id: "description",
    header: "Description",
    accessor: (row) => row.description ?? "",
    mobilePriority: 2,
  },
];

const PRODUCT_GROUP_COLUMNS: readonly DataTableColumn<SimpleEntityRow>[] = [
  ...BASE_COLUMNS,
  {
    id: "product_count",
    header: "Product count",
    accessor: (row) => row.product_count ?? 0,
    cell: (row) => (
      <span className="inline-flex items-center gap-2">
        {row.product_count ?? 0}
        <Button asChild variant="outline" size="sm">
          <Link
            href={`/products?product-group=${row.id}`}
            aria-label={`Show products of ${row.name}`}
          >
            Products
          </Link>
        </Button>
      </span>
    ),
    align: "end",
    mobilePriority: 3,
  },
];

export interface SimpleEntityListProps {
  readonly kind: SimpleEntityKind;
  readonly rows: readonly SimpleEntityRow[];
  readonly includeDisabled: boolean;
}

export function SimpleEntityList({ kind, rows, includeDisabled }: SimpleEntityListProps) {
  const config = SIMPLE_ENTITIES[kind];
  return (
    <MasterDataList<SimpleEntityRow>
      title={config.listTitle}
      tableId={config.tableId}
      entity={config.entity}
      rows={rows}
      columns={kind === "product-group" ? PRODUCT_GROUP_COLUMNS : BASE_COLUMNS}
      includeDisabled={includeDisabled}
      deleteConfirm={config.deleteConfirm}
      emptyTitle={config.emptyTitle}
      renderDialog={(target, close) => (
        <SimpleEntityEditDialog
          key={target === "new" ? "new" : target.id}
          kind={kind}
          row={target === "new" ? null : target}
          onClose={close}
        />
      )}
    />
  );
}
