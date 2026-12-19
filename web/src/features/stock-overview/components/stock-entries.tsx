"use client";
// Owner WP: P5-07
// Legacy: views/stockentries.blade.php, public/viewjs/stockentries.js
import { HistoryIcon, PackageOpenIcon, PencilIcon, UtensilsIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ProductCardDialog } from "@/components/grocy/cards/product-card";
import {
  DataTable,
  type DataTableColumn,
  type DataTableRowAction,
  type DataTableSort,
} from "@/components/grocy/data-table";
import { SAVE_ERROR_MESSAGE, errorDetails } from "@/components/grocy/form";
import { StockPagesNav, stockPageHref } from "@/components/grocy/navigation/stock-pages-nav";
import {
  FilterBar,
  ListPage,
  STATUS_ROW_CLASS,
  SelectFilter,
  showBookingToast,
} from "@/components/grocy/page-templates";
import { selectPluralForm } from "@/i18n";
import { formatQuantityAmount, type FormatOptions } from "@/lib/format";

import { consumeProduct, movedOnOpenLocation, openProduct, undoBooking } from "../api";
import type { StockEntriesData, StockEntryRow } from "../types";

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "product", desc: false }];

function DateWithTimeago({ date, relative }: { readonly date: string; readonly relative: string }) {
  return (
    <span>
      {date} <time className="text-xs text-muted-foreground">{relative}</time>
    </span>
  );
}

function buildColumns(
  data: StockEntriesData,
  openCard: (productId: number) => void,
): DataTableColumn<StockEntryRow>[] {
  const f = data.features;
  return [
    {
      id: "product",
      header: "Product",
      accessor: (row) => row.product_name,
      allowGrouping: true,
      mobilePriority: 1,
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => openCard(row.product_id)}
        >
          {row.product_name}
        </button>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      accessor: (row) => row.amount_text,
      sortValue: (row) => row.amount,
      mobilePriority: 2,
      cell: (row) => (
        <span>
          {row.amount_text} {row.opened ? <span className="text-xs italic">Opened</span> : null}
        </span>
      ),
    },
    {
      id: "due_date",
      header: "Due date",
      accessor: (row) => row.best_before_date,
      groupValue: (row) => row.due.date,
      mobilePriority: 3,
      disabled: !f.dueDateTracking,
      cell: (row) => <DateWithTimeago {...row.due} />,
    },
    {
      id: "location",
      header: "Location",
      accessor: (row) => row.location_name,
      allowGrouping: true,
      disabled: !f.locationTracking,
    },
    {
      id: "store",
      header: "Store",
      accessor: (row) => row.store_name,
      allowGrouping: true,
      disabled: !f.priceTracking,
    },
    {
      id: "price",
      header: "Price",
      accessor: (row) => row.price_text,
      sortValue: (row) => row.price,
      disabled: !f.priceTracking,
      cell: (row) => <span title={row.price_title}>{row.price_text}</span>,
    },
    {
      id: "purchased_date",
      header: "Purchased date",
      accessor: (row) => row.purchased_date,
      groupValue: (row) => row.purchased_date,
      cell: (row) => <DateWithTimeago {...row.purchased} />,
    },
    {
      id: "timestamp",
      header: "Timestamp",
      accessor: (row) => row.row_created_timestamp,
      defaultHidden: true,
      cell: (row) => <DateWithTimeago {...row.timestamp} />,
    },
    { id: "note", header: "Note", accessor: (row) => row.note },
  ];
}

export interface StockEntriesProps {
  readonly data: StockEntriesData;
  readonly formatOptions: FormatOptions;
}

export function StockEntries({ data, formatOptions }: StockEntriesProps) {
  const router = useRouter();
  const here = `${usePathname()}?${useSearchParams().toString()}`.replace(/\?$/, "");
  const [productId, setProductId] = useState(data.productId);
  const [location, setLocation] = useState("");
  const [cardProductId, setCardProductId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const f = data.features;

  const columns = useMemo(() => buildColumns(data, setCardProductId), [data]);
  const rows = useMemo(
    () =>
      data.rows.filter(
        (row) =>
          (productId === "" || String(row.product_id) === productId) &&
          (location === "" || row.location_name === location),
      ),
    [data.rows, productId, location],
  );

  const qty = (amount: number) => formatQuantityAmount(amount, formatOptions);
  const fail = (error: unknown) => toast.error(errorDetails(error) ?? SAVE_ERROR_MESSAGE);
  const unit = (row: StockEntryRow, amount: number) =>
    selectPluralForm(amount, row.qu_stock_name, row.qu_stock_name_plural);

  /** `.stock-consume-button`: consume exactly this entry. */
  const consume = async (row: StockEntryRow, spoiled: boolean) => {
    setBusy(true);
    try {
      const booking = await consumeProduct(row.product_id, {
        amount: row.amount,
        spoiled,
        location_id: row.location_id,
        stock_entry_id: row.stock_id,
        exact_amount: true,
      });
      showBookingToast({
        message: `Removed ${qty(row.amount)} ${unit(row, row.amount)} of ${row.product_name} from stock${
          spoiled ? " (Spoiled)" : ""
        }`,
        onUndo: () => undoBooking(Number(booking.id)),
        afterUndo: () => router.refresh(),
      });
      router.refresh();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  /** `.product-open-button`: open this entry. */
  const open = async (row: StockEntryRow) => {
    setBusy(true);
    try {
      const booking = await openProduct(row.product_id, {
        amount: row.amount,
        stock_entry_id: row.stock_id,
      });
      showBookingToast({
        message: `Marked ${qty(row.amount)} ${unit(row, row.amount)} of ${row.product_name} as opened`,
        onUndo: () => undoBooking(Number(booking.id)),
        afterUndo: () => router.refresh(),
      });
      const movedTo = await movedOnOpenLocation(row.product_id);
      if (movedTo !== null) toast.info(`Moved to ${movedTo}`);
      router.refresh();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const rowActions = (row: StockEntryRow): DataTableRowAction[] => {
    const p = row.product_id;
    const target = `product=${p}&locationId=${row.location_id ?? ""}&stockId=${row.stock_id}`;
    const actions: DataTableRowAction[] = [
      {
        label: "Consume this stock entry",
        icon: <UtensilsIcon />,
        inline: true,
        destructive: true,
        disabled: busy,
        onSelect: () => void consume(row, false),
      },
    ];
    if (f.openedTracking) {
      actions.push({
        label: "Mark this stock entry as open",
        icon: <PackageOpenIcon />,
        inline: true,
        disabled: busy || row.open_disabled,
        onSelect: () => void open(row),
      });
    }
    actions.push({
      label: "Edit stock entry",
      icon: <PencilIcon />,
      inline: true,
      href: `/stockentry/${row.id}?returnto=${encodeURIComponent(here)}`,
    });
    // ADD-002: the product's journal right after the entry's own actions.
    actions.push({
      label: `Stock journal of ${row.product_name}`,
      icon: <HistoryIcon />,
      inline: true,
      href: stockPageHref("journal", p),
    });
    if (f.shoppingList) {
      actions.push({
        label: "Add to shopping list",
        href: `/shoppinglistitem/new?updateexistingproduct&list=1&product=${p}`,
      });
    }
    actions.push(
      { label: "Purchase", href: `/purchase?product=${p}` },
      { label: "Consume", href: `/consume?${target}` },
    );
    if (f.locationTracking) actions.push({ label: "Transfer", href: `/transfer?${target}` });
    actions.push(
      { label: "Inventory", href: `/inventory?product=${p}` },
      {
        label: "Consume this stock entry as spoiled",
        disabled: busy,
        onSelect: () => void consume(row, true),
      },
    );
    if (f.recipes) {
      actions.push({
        label: "Search for recipes containing this product",
        href: `/recipes?search=${encodeURIComponent(row.product_name)}`,
      });
    }
    actions.push(
      { label: "Product overview", onSelect: () => setCardProductId(p) },
      { label: "Stock journal summary", href: stockPageHref("summary", p) },
      { label: "Edit product", href: `/product/${p}` },
      {
        label: "Download Stock entry Grocycode",
        href: `/stockentry/${row.id}/grocycode?download=true`,
      },
    );
    return actions;
  };

  return (
    <ListPage
      title="Stock entries"
      filters={
        data.embedded ? undefined : (
          <>
            <StockPagesNav current="entries" productId={productId} />
            <FilterBar
              onClear={() => {
                setProductId("");
                setLocation("");
              }}
            >
              <SelectFilter
                label="Product"
                value={productId}
                onChange={setProductId}
                options={data.products.map((p) => ({ value: String(p.id), label: p.name }))}
              />
              {f.locationTracking ? (
                <SelectFilter
                  label="Location"
                  value={location}
                  onChange={setLocation}
                  options={data.locations.map((l) => ({ value: l.name, label: l.name }))}
                />
              ) : null}
            </FilterBar>
          </>
        )
      }
    >
      <DataTable
        tableId="stockentries-table"
        label="Stock entries"
        data={rows}
        columns={columns}
        getRowId={(row) => String(row.id)}
        defaultSort={DEFAULT_SORT}
        maxHeight={null}
        rowClassName={(row) => (row.tone ? STATUS_ROW_CLASS[row.tone] : undefined)}
        rowActions={rowActions}
      />
      <ProductCardDialog
        open={cardProductId !== null}
        onOpenChange={(isOpen) => !isOpen && setCardProductId(null)}
        productId={cardProductId}
        formatOptions={formatOptions}
      />
    </ListPage>
  );
}
