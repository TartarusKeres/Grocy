"use client";
// Owner WP: P5-11
// Legacy: views/stockjournal.blade.php, public/viewjs/stockjournal.js
import { LayersIcon, UndoIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { api } from "@/client/api";
import {
  DataTable,
  type DataTableColumn,
  type DataTableRowAction,
  type DataTableSort,
} from "@/components/grocy/data-table";
import { StockPagesNav, stockPageHref } from "@/components/grocy/navigation/stock-pages-nav";
import {
  FilterBar,
  JournalPage,
  SearchFilter,
  SelectFilter,
  UNDONE_ROW_CLASS,
  useJournalUndo,
} from "@/components/grocy/page-templates";

import { TRANSACTION_TYPE_OPTIONS, transactionTypeLabel } from "../transaction-types";
import type { StockJournalData, StockJournalRow } from "../types";

const DATE_RANGES = [
  { value: "1", label: "1 month" },
  { value: "6", label: "6 months" },
  { value: "12", label: "1 year" },
  { value: "24", label: "2 years" },
  { value: "9999", label: "All" },
];

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "time", desc: true }];

function buildColumns(locationTracking: boolean): DataTableColumn<StockJournalRow>[] {
  return [
    {
      id: "product",
      header: "Product",
      accessor: (row) => row.product_name,
      allowGrouping: true,
      mobilePriority: 1,
      cell: (row) => (
        <span>
          <span>{row.product_name}</span>
          {row.undone_on ? (
            <span className="block text-xs">
              Undone on {row.undone_on.date}{" "}
              <time className="text-muted-foreground">{row.undone_on.relative}</time>
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      accessor: (row) => row.amount_text,
      sortValue: (row) => row.amount,
      mobilePriority: 2,
    },
    {
      id: "time",
      header: "Transaction time",
      accessor: (row) => row.row_created_timestamp,
      mobilePriority: 3,
      cell: (row) => (
        <span>
          {row.time.date} <time className="text-xs text-muted-foreground">{row.time.relative}</time>
        </span>
      ),
    },
    {
      id: "transaction_type",
      header: "Transaction type",
      accessor: (row) => transactionTypeLabel(row.transaction_type),
      allowGrouping: true,
      cell: (row) => (
        <span>
          {transactionTypeLabel(row.transaction_type)}
          {row.spoiled ? <span className="ml-1 text-muted-foreground italic">Spoiled</span> : null}
        </span>
      ),
    },
    {
      id: "location",
      header: "Location",
      accessor: (row) => row.location_name,
      allowGrouping: true,
      disabled: !locationTracking,
    },
    {
      id: "user",
      header: "Done by",
      accessor: (row) => row.user_display_name,
      allowGrouping: true,
    },
    { id: "note", header: "Note", accessor: (row) => row.note },
  ];
}

export function StockJournal({ data }: { readonly data: StockJournalData }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const undo = useJournalUndo();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [location, setLocation] = useState("");
  const [user, setUser] = useState("");

  const { locationTracking, shoppingList, recipes } = data.features;
  const columns = useMemo(() => buildColumns(locationTracking), [locationTracking]);

  const userName = data.users.find((u) => String(u.id) === user)?.name;
  const rows = useMemo(
    () =>
      data.rows.filter(
        (row) =>
          (type === "" || row.transaction_type === type) &&
          (location === "" || String(row.location_id) === location) &&
          (userName === undefined || row.user_display_name === userName),
      ),
    [data.rows, type, location, userName],
  );

  /** Server-side filters (`product`, `months`) reload the page like legacy. */
  const navigate = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString().replace(/embedded=(&|$)/, "embedded$1");
    // ADD-002: a filter change replaces the entry, so Back leaves the page.
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const clear = () => {
    setSearch("");
    setType("");
    setLocation("");
    setUser("");
    navigate({ months: null, ...(data.embedded ? {} : { product: null }) });
  };

  const rowActions = (row: StockJournalRow): DataTableRowAction[] => {
    const p = row.product_id;
    const actions: DataTableRowAction[] = [
      {
        label: "Undo transaction",
        icon: <UndoIcon />,
        inline: true,
        disabled: row.undone,
        onSelect: () =>
          void undo({
            run: () =>
              api.POST("/stock/bookings/{bookingId}/undo", {
                params: { path: { bookingId: row.id } },
              }),
            // The server marks every row of the correlation undone; reload them.
            onDone: () => router.refresh(),
          }),
      },
      // ADD-002: the product's stock entries right after Undo.
      {
        label: `Stock entries of ${row.product_name}`,
        icon: <LayersIcon />,
        inline: true,
        href: stockPageHref("entries", p),
      },
    ];
    if (shoppingList) {
      actions.push({
        label: "Add to shopping list",
        href: `/shoppinglistitem/new?updateexistingproduct&list=1&product=${p}`,
      });
    }
    actions.push(
      { label: "Purchase", href: `/purchase?product=${p}` },
      { label: "Consume", href: `/consume?product=${p}` },
    );
    if (locationTracking) actions.push({ label: "Transfer", href: `/transfer?product=${p}` });
    actions.push({ label: "Inventory", href: `/inventory?product=${p}` });
    if (recipes) {
      actions.push({
        label: "Search for recipes containing this product",
        href: `/recipes?search=${encodeURIComponent(row.product_name)}`,
      });
    }
    actions.push(
      { label: "Stock journal summary", href: stockPageHref("summary", p) },
      { label: "Edit product", href: `/product/${p}` },
      { label: "Download Product Grocycode", href: `/product/${p}/grocycode?download=true` },
    );
    return actions;
  };

  return (
    <JournalPage
      title="Stock journal"
      filters={
        <>
          {data.embedded ? null : <StockPagesNav current="journal" productId={data.productId} />}
          <FilterBar onClear={clear}>
            <SearchFilter value={search} onChange={setSearch} />
            {data.embedded ? null : (
              <SelectFilter
                label="Product"
                value={data.productId}
                onChange={(value) => navigate({ product: value === "" ? null : value })}
                options={data.products.map((p) => ({ value: String(p.id), label: p.name }))}
              />
            )}
            <SelectFilter
              label="Transaction type"
              value={type}
              onChange={setType}
              options={TRANSACTION_TYPE_OPTIONS}
            />
            {locationTracking ? (
              <SelectFilter
                label="Location"
                value={location}
                onChange={setLocation}
                options={data.locations.map((l) => ({ value: String(l.id), label: l.name }))}
              />
            ) : null}
            <SelectFilter
              label="User"
              value={user}
              onChange={setUser}
              options={data.users.map((u) => ({ value: String(u.id), label: u.name }))}
            />
            <SelectFilter
              label="Date range"
              value={data.months === "9999" ? "" : data.months}
              onChange={(value) => navigate({ months: value === "" ? "9999" : value })}
              options={DATE_RANGES.filter((r) => r.value !== "9999").concat(
                DATE_RANGES.some((r) => r.value === data.months)
                  ? []
                  : [{ value: data.months, label: `${data.months} months` }],
              )}
            />
          </FilterBar>
        </>
      }
    >
      <DataTable
        tableId="stock-journal-table"
        label="Stock journal"
        data={rows}
        columns={columns}
        getRowId={(row) => String(row.id)}
        search={search}
        defaultSort={DEFAULT_SORT}
        maxHeight={null}
        rowClassName={(row) => (row.undone ? UNDONE_ROW_CLASS : undefined)}
        rowActions={rowActions}
      />
    </JournalPage>
  );
}
