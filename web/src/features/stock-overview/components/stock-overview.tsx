"use client";
// Owner WP: P5-07
// Legacy: views/stockoverview.blade.php, public/viewjs/stockoverview.js
import {
  BoxIcon,
  HistoryIcon,
  LayersIcon,
  PackageOpenIcon,
  ShoppingCartIcon,
  SigmaIcon,
  UtensilsIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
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
  OverviewPage,
  STATUS_ROW_CLASS,
  SearchFilter,
  SelectFilter,
  StatusSummary,
  showBookingToast,
  type StatusSummaryItem,
} from "@/components/grocy/page-templates";
import { RichTextContent } from "@/components/grocy/rich-text";
import { useHasPermission } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { selectPluralForm } from "@/i18n";
import { formatQuantityAmount, type FormatOptions } from "@/lib/format";

import { consumeProduct, movedOnOpenLocation, openProduct, undoTransaction } from "../api";
import type { StockOverviewData, StockOverviewRow, StockStatus } from "../types";

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "next_due_date", desc: false }];

function DateWithTimeago({ date, relative }: { readonly date: string; readonly relative: string }) {
  return (
    <span>
      {date} <time className="text-xs text-muted-foreground">{relative}</time>
    </span>
  );
}

function PriceCell({
  text,
  title,
}: {
  readonly text: string | null;
  readonly title: string | null;
}) {
  return text ? <span title={title ?? undefined}>{text}</span> : null;
}

function buildColumns(
  data: StockOverviewData,
  openCard: (productId: number) => void,
): DataTableColumn<StockOverviewRow>[] {
  const { features: f, energyUnit, showShoppingListIcon } = data;
  return [
    {
      id: "product",
      header: "Product",
      accessor: (row) => row.product_name,
      searchValue: (row) => `${row.product_name} ${row.product_barcodes}`,
      mobilePriority: 1,
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline max-md:min-h-10"
          onClick={() => openCard(row.product_id)}
        >
          {row.product_name}
        </button>
      ),
    },
    {
      id: "product_group",
      header: "Product group",
      accessor: (row) => row.product_group_name,
      allowGrouping: true,
      defaultHidden: true,
    },
    {
      id: "amount",
      header: "Amount",
      accessor: (row) => row.amount_text,
      sortValue: (row) => row.amount_sort,
      mobilePriority: 2,
      cell: (row) => (
        <span>
          {row.no_own_stock ? null : (
            <span>
              {row.amount_text}{" "}
              {row.opened_text ? <span className="text-xs italic">{row.opened_text}</span> : null}
            </span>
          )}
          {row.aggregated_text !== null ? (
            <span className="ml-1 text-muted-foreground">
              <SigmaIcon aria-label="Aggregated amount" className="inline size-3.5" />{" "}
              {row.aggregated_text}
              {row.aggregated_opened_text ? (
                <span className="ml-1 text-xs italic">{row.aggregated_opened_text}</span>
              ) : null}
            </span>
          ) : null}
          {showShoppingListIcon && row.on_shopping_list ? (
            <span
              className="ml-1 text-muted-foreground"
              title="This product is currently on a shopping list"
            >
              <ShoppingCartIcon
                aria-label="This product is currently on a shopping list"
                className="inline size-3.5"
              />
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "value",
      header: "Value",
      accessor: (row) => row.value_text,
      sortValue: (row) => row.value,
      defaultHidden: true,
      disabled: !f.priceTracking,
    },
    {
      id: "next_due_date",
      header: "Next due date",
      accessor: (row) => row.best_before_date,
      groupValue: (row) => row.next_due.date,
      mobilePriority: 3,
      disabled: !f.dueDateTracking,
      cell: (row) => <DateWithTimeago {...row.next_due} />,
    },
    {
      id: "calories_per_unit",
      header: `${energyUnit} (Per stock quantity unit)`,
      accessor: (row) => row.calories_per_unit_text,
      defaultHidden: true,
    },
    {
      id: "calories",
      header: energyUnit,
      accessor: (row) => row.calories_text,
      sortValue: (row) => row.calories,
      defaultHidden: true,
    },
    {
      id: "last_purchased",
      header: "Last purchased",
      accessor: (row) => row.last_purchased.date,
      allowGrouping: true,
      defaultHidden: true,
      cell: (row) => <DateWithTimeago {...row.last_purchased} />,
    },
    {
      id: "last_price",
      header: "Last price",
      accessor: (row) => row.last_price_text,
      sortValue: (row) => row.last_price,
      defaultHidden: true,
      disabled: !f.priceTracking,
      cell: (row) => <PriceCell text={row.last_price_text} title={row.last_price_title} />,
    },
    {
      id: "min_stock_amount",
      header: "Min. stock amount",
      accessor: (row) => row.min_stock_amount_text,
      sortValue: (row) => row.min_stock_amount,
      allowGrouping: true,
      defaultHidden: true,
    },
    {
      id: "product_description",
      header: "Product description",
      accessor: (row) => row.product_description,
      defaultHidden: true,
      cell: (row) => <RichTextContent html={row.product_description} />,
    },
    {
      id: "parent_product",
      header: "Parent product",
      accessor: (row) => row.parent_product_name,
      allowGrouping: true,
      defaultHidden: true,
      cell: (row) =>
        row.parent_product_id !== null ? (
          <button
            type="button"
            className="text-left hover:underline max-md:min-h-10"
            onClick={() => openCard(row.parent_product_id!)}
          >
            {row.parent_product_name}
          </button>
        ) : null,
    },
    {
      id: "default_location",
      header: "Default location",
      accessor: (row) => row.default_location_name,
      allowGrouping: true,
      defaultHidden: true,
    },
    // Extension point (P2-18): the "Product picture" column goes here.
    {
      id: "average_price",
      header: "Average price",
      accessor: (row) => row.average_price_text,
      sortValue: (row) => row.average_price,
      defaultHidden: true,
      disabled: !f.priceTracking,
      cell: (row) => <PriceCell text={row.average_price_text} title={row.average_price_title} />,
    },
    {
      id: "default_store",
      header: "Default store",
      accessor: (row) => row.default_store_name,
      allowGrouping: true,
      defaultHidden: true,
      disabled: !f.priceTracking,
    },
  ];
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** Status messages (legacy `#info-*-products`), each a filter chip. */
function statusItems(data: StockOverviewData): StatusSummaryItem[] {
  const { counts, dueSoonDays, features } = data;
  const items: StatusSummaryItem[] = [];
  if (features.dueDateTracking) {
    items.push(
      {
        id: "expired",
        label: plural(counts.expired, "product is expired", "products are expired"),
        count: counts.expired,
        tone: "destructive",
      },
      {
        id: "overdue",
        label: plural(counts.overdue, "product is overdue", "products are overdue"),
        count: counts.overdue,
        tone: "muted",
      },
      {
        id: "duesoon",
        label: `${plural(counts.duesoon, "product is due", "products are due")} ${
          dueSoonDays === 1 ? "within the next day" : `within the next ${dueSoonDays} days`
        }`,
        count: counts.duesoon,
        tone: "warning",
      },
    );
  }
  items.push({
    id: "belowminstockamount",
    label: plural(
      counts.belowminstockamount,
      "product is below defined min. stock amount",
      "products are below defined min. stock amount",
    ),
    count: counts.belowminstockamount,
    tone: "info",
  });
  return items;
}

export interface StockOverviewProps {
  readonly data: StockOverviewData;
  readonly formatOptions: FormatOptions;
}

export function StockOverview({ data, formatOptions }: StockOverviewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState("");
  const [cardProductId, setCardProductId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const canConsume = useHasPermission("STOCK_CONSUME");
  const canPurchase = useHasPermission("STOCK_PURCHASE");
  const canTransfer = useHasPermission("STOCK_TRANSFER");
  const canInventory = useHasPermission("STOCK_INVENTORY");
  const canAddToList = useHasPermission("SHOPPINGLIST_ITEMS_ADD");
  const canEditProduct = useHasPermission("MASTER_DATA_EDIT");
  const f = data.features;

  const columns = useMemo(() => buildColumns(data, setCardProductId), [data]);

  const rows = useMemo(
    () =>
      data.rows.filter(
        (row) =>
          (location === "" || row.location_names.includes(location)) &&
          (group === "" || row.product_group_name === group) &&
          (status === "" || row.statuses.includes(status as StockStatus)),
      ),
    [data.rows, location, group, status],
  );

  const qty = (amount: number) => formatQuantityAmount(amount, formatOptions);
  const fail = (error: unknown) => toast.error(errorDetails(error) ?? SAVE_ERROR_MESSAGE);

  /** Consume buttons (`.product-consume-button`): book, toast with Undo, reload the rows. */
  const consume = async (row: StockOverviewRow, amount: number, shownAmount: number) => {
    setBusy(true);
    try {
      const booking = await consumeProduct(row.product_id, {
        amount,
        spoiled: false,
        allow_subproduct_substitution: true,
      });
      const unit = selectPluralForm(amount, row.qu_stock_name, row.qu_stock_name_plural);
      showBookingToast({
        message: `Removed ${qty(shownAmount)} ${unit} of ${row.product_name} from stock`,
        onUndo: () => undoTransaction(String(booking.transaction_id)),
        afterUndo: () => router.refresh(),
      });
      router.refresh();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  /** Open button (`.product-open-button`). */
  const open = async (row: StockOverviewRow) => {
    setBusy(true);
    try {
      const amount = row.quick_open_amount;
      const booking = await openProduct(row.product_id, {
        amount,
        allow_subproduct_substitution: true,
      });
      showBookingToast({
        message: `Marked ${qty(amount)} ${row.qu_stock_name} of ${row.product_name} as opened`,
        onUndo: () => undoTransaction(String(booking.transaction_id)),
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

  const rowActions = (row: StockOverviewRow): DataTableRowAction[] => {
    const p = row.product_id;
    const actions: DataTableRowAction[] = [];
    if (canConsume) {
      actions.push(
        {
          label: `Consume ${row.quick_consume_label} of ${row.product_name}`,
          icon: <UtensilsIcon />,
          inline: true,
          disabled: busy || row.quick_consume_disabled,
          onSelect: () => void consume(row, row.quick_consume_amount, row.quick_consume_amount),
        },
        {
          label: `Consume all ${row.product_name} which are currently in stock`,
          icon: <BoxIcon />,
          inline: true,
          destructive: true,
          disabled: busy || row.consume_all_disabled,
          // Tare-handled products consume the tare weight; the toast names the stock amount.
          onSelect: () => void consume(row, row.consume_all_amount, row.amount),
        },
      );
    }
    if (f.openedTracking) {
      actions.push({
        label: `Mark ${row.quick_open_label} of ${row.product_name} as open`,
        icon: <PackageOpenIcon />,
        inline: true,
        disabled: busy || row.quick_open_disabled,
        onSelect: () => void open(row),
      });
    }
    // ADD-002: the product's entries and journal come first (icon buttons on desktop).
    actions.push(
      {
        label: `Stock entries of ${row.product_name}`,
        icon: <LayersIcon />,
        inline: true,
        href: stockPageHref("entries", p),
      },
      {
        label: `Stock journal of ${row.product_name}`,
        icon: <HistoryIcon />,
        inline: true,
        href: stockPageHref("journal", p),
      },
    );
    if (f.shoppingList && canAddToList) {
      actions.push({
        label: "Add to shopping list",
        href: `/shoppinglistitem/new?updateexistingproduct&list=1&product=${p}`,
      });
    }
    if (canPurchase) actions.push({ label: "Purchase", href: `/purchase?product=${p}` });
    if (canConsume) {
      actions.push({
        label: "Consume",
        href: `/consume?product=${p}`,
        disabled: !row.has_aggregated_stock,
      });
    }
    if (f.locationTracking && canTransfer) {
      actions.push({
        label: "Transfer",
        href: `/transfer?product=${p}`,
        disabled: !row.has_own_stock,
      });
    }
    if (canInventory) actions.push({ label: "Inventory", href: `/inventory?product=${p}` });
    if (f.recipes) {
      actions.push({
        label: "Search for recipes containing this product",
        href: `/recipes?search=${encodeURIComponent(row.product_name)}`,
      });
    }
    actions.push(
      { label: "Product overview", onSelect: () => setCardProductId(p) },
      { label: "Stock journal summary", href: stockPageHref("summary", p) },
    );
    if (canEditProduct) {
      actions.push({
        label: "Edit product",
        href: `/product/${p}?returnto=${encodeURIComponent("/stockoverview")}`,
      });
    }
    actions.push({
      label: "Download Product Grocycode",
      href: `/product/${p}/grocycode?download=true`,
    });
    return actions;
  };

  const clear = () => {
    setSearch("");
    setLocation("");
    setGroup("");
    setStatus("");
  };

  const statusOptions = [
    ...(f.dueDateTracking
      ? [
          { value: "duesoon", label: "Due soon" },
          { value: "overdue", label: "Overdue" },
          { value: "expired", label: "Expired" },
        ]
      : []),
    { value: "belowminstockamount", label: "Below min. stock amount" },
    { value: "instockX", label: "In stock products" },
  ];

  const reports = [
    ...(f.locationTracking
      ? [{ label: "Location Content Sheet", href: "/locationcontentsheet" }]
      : []),
    ...(f.priceTracking ? [{ label: "Spendings", href: "/stockreports/spendings" }] : []),
  ];

  return (
    <OverviewPage
      title="Stock overview"
      description={<span data-testid="stock-overview-summary">{data.summary}</span>}
      actions={
        reports.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="lg">
                Reports
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {reports.map((r) => (
                <DropdownMenuItem key={r.href} onSelect={() => router.push(r.href)}>
                  {r.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : undefined
      }
      summary={
        <>
          <StockPagesNav current="overview" />
          <StatusSummary
            items={statusItems(data)}
            value={status === "" ? null : status}
            onChange={(value) => setStatus(value ?? "")}
          />
        </>
      }
      filters={
        <FilterBar onClear={clear}>
          <SearchFilter value={search} onChange={setSearch} />
          {f.locationTracking ? (
            <SelectFilter
              label="Location"
              value={location}
              onChange={setLocation}
              options={data.locations.map((l) => ({ value: l.name, label: l.name }))}
            />
          ) : null}
          <SelectFilter
            label="Product group"
            value={group}
            onChange={setGroup}
            options={data.productGroups.map((g) => ({ value: g.name, label: g.name }))}
          />
          <SelectFilter
            label="Status"
            value={status}
            onChange={setStatus}
            options={statusOptions}
          />
        </FilterBar>
      }
    >
      <DataTable
        tableId="stock-overview-table"
        label="Stock overview"
        data={rows}
        columns={columns}
        getRowId={(row) => String(row.product_id)}
        search={search}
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
    </OverviewPage>
  );
}
