"use client";
// Owner WP: P5-11
// Legacy: views/stockjournalsummary.blade.php, public/viewjs/stockjournalsummary.js
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import { StockPagesNav } from "@/components/grocy/navigation/stock-pages-nav";
import {
  FilterBar,
  JournalPage,
  SearchFilter,
  SelectFilter,
} from "@/components/grocy/page-templates";

import { TRANSACTION_TYPE_OPTIONS, transactionTypeLabel } from "../transaction-types";
import type { JournalSummaryData, JournalSummaryRow } from "../types";

const columns: DataTableColumn<JournalSummaryRow>[] = [
  {
    id: "product",
    header: "Product",
    accessor: (row) => row.product_name,
    allowGrouping: true,
    mobilePriority: 1,
  },
  {
    id: "transaction_type",
    header: "Transaction type",
    accessor: (row) => transactionTypeLabel(row.transaction_type),
    allowGrouping: true,
    mobilePriority: 2,
  },
  {
    id: "user",
    header: "User",
    accessor: (row) => row.user_display_name,
    allowGrouping: true,
    mobilePriority: 3,
  },
  {
    id: "amount",
    header: "Amount",
    accessor: (row) => row.amount_text,
    sortValue: (row) => row.amount,
  },
];

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "product", desc: false }];

export function JournalSummary({ data }: { readonly data: JournalSummaryData }) {
  const [search, setSearch] = useState("");
  const [product, setProduct] = useState("");
  // The server already filters by `?product_id=` (legacy); the switcher carries it on (ADD-002).
  const urlProduct = useSearchParams().get("product_id") ?? "";
  const [type, setType] = useState("");
  const [user, setUser] = useState("");

  const rows = useMemo(
    () =>
      data.rows.filter(
        (row) =>
          (product === "" || String(row.product_id) === product) &&
          (type === "" || row.transaction_type === type) &&
          (user === "" || String(row.user_id) === user),
      ),
    [data.rows, product, type, user],
  );

  const clear = () => {
    setSearch("");
    setProduct("");
    setType("");
    setUser("");
  };

  return (
    <JournalPage
      title="Stock journal summary"
      filters={
        <>
          {data.embedded ? null : (
            <StockPagesNav current="summary" productId={product || urlProduct} />
          )}
          <FilterBar onClear={clear}>
            <SearchFilter value={search} onChange={setSearch} />
            {data.embedded ? null : (
              <SelectFilter
                label="Product"
                value={product}
                onChange={setProduct}
                options={data.products.map((p) => ({ value: String(p.id), label: p.name }))}
              />
            )}
            <SelectFilter
              label="Transaction type"
              value={type}
              onChange={setType}
              options={TRANSACTION_TYPE_OPTIONS}
            />
            <SelectFilter
              label="User"
              value={user}
              onChange={setUser}
              options={data.users.map((u) => ({ value: String(u.id), label: u.name }))}
            />
          </FilterBar>
        </>
      }
    >
      <DataTable
        tableId="stock-journal-summary-table"
        label="Stock journal summary"
        data={rows}
        columns={columns}
        getRowId={(row) => row.key}
        search={search}
        defaultSort={DEFAULT_SORT}
        maxHeight={null}
      />
    </JournalPage>
  );
}
