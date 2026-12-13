"use client";
// Owner WP: P5-12
/**
 * The shopping list page (legacy `shoppinglist` view + `shoppinglist.js`): list select and List
 * actions (multiple lists feature), Add item, Clear list, Clear done items, Stock actions, the
 * below-min-stock status message, Search / Status filters, the items table (grouped by product
 * group), row actions, Notes (list description) and the print dialog.
 *
 * After a write the page refreshes its server data (`router.refresh()`), or navigates to
 * `/shoppinglist?list=<id>` where legacy did (`ShoppingListChanged`, copy, delete list).
 */
import {
  CheckIcon,
  ChevronDownIcon,
  PencilIcon,
  PlusIcon,
  ShoppingCartIcon,
  TrashIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { ProductCardDialog } from "@/components/grocy/cards/product-card";
import { DataTable, type DataTableColumn } from "@/components/grocy/data-table";
import { showGenericError } from "@/components/grocy/form";
import {
  EmptyState,
  FilterBar,
  ListPage,
  SearchFilter,
  SelectFilter,
  STATUS_ROW_CLASS,
  type PageAction,
} from "@/components/grocy/page-templates";
import { RichTextEditor } from "@/components/grocy/rich-text";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { useFeatureFlag } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { selectPluralForm, sprintf } from "@/i18n";
import { createFormatter } from "@/lib/format";
import { cn } from "@/lib/utils";

import {
  addMissingProducts,
  addOverdueAndExpiredProducts,
  clearList,
  copyList,
  deleteObject,
  saveObject,
  setItemDone,
} from "../api";
import type { ItemFormData, ShoppingListItemView, ShoppingListPageData } from "../types";
import {
  filterByStatus,
  STATUS_FILTER,
  STATUS_FILTER_OPTIONS,
  statusText,
  stockAddItems,
} from "../view-model";

import { ShoppingListItemDialog } from "./item-form";
import { PrintDialog, ShoppingListPrintView, usePrint } from "./print";
import { ShoppingListEditDialog } from "./shopping-list-form";
import { StockAddWorkflow } from "./stock-add-workflow";

type ItemTarget = ShoppingListItemView | "new";
type Workflow = { items: ShoppingListItemView[]; all: boolean; index: number };

const DEFAULT_GROUP_BY = "product_group";

export interface ShoppingListPageProps {
  readonly data: ShoppingListPageData;
  /** Lists, products, units and conversions of the item dialog (create mode). */
  readonly itemForm: ItemFormData;
}

export function ShoppingListPage({ data, itemForm }: ShoppingListPageProps) {
  const router = useRouter();
  const confirm = useConfirm();
  const stockFeature = useFeatureFlag("STOCK");
  const priceTracking = useFeatureFlag("STOCK_PRICE_TRACKING");
  const multipleLists = useFeatureFlag("SHOPPINGLIST_MULTIPLE_LISTS");
  const fmt = useMemo(() => createFormatter(data.formatOptions), [data.formatOptions]);
  const listId = data.selectedListId;
  const list = data.selectedList;

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [editingItem, setEditingItem] = useState<ItemTarget | null>(null);
  const [editingList, setEditingList] = useState<"new" | "edit" | null>(null);
  const [cardProductId, setCardProductId] = useState<number | null>(null);
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [notes, setNotes] = useState(list?.description ?? "");
  const [notesDirty, setNotesDirty] = useState(false);
  const print = usePrint();

  const openList = useCallback((id: number) => router.push(`/shoppinglist?list=${id}`), [router]);
  const run = useCallback(
    async (action: () => Promise<unknown>, after: () => void = () => router.refresh()) => {
      try {
        await action();
        after();
      } catch (error) {
        showGenericError("Error while saving", error);
      }
    },
    [router],
  );

  const amountText = useCallback(
    (item: ShoppingListItemView) => {
      const amount = fmt.quantityAmount(item.amount);
      if (item.product_id === null) return amount;
      const unit = selectPluralForm(
        item.amount,
        item.qu_name ?? "",
        item.qu_name_plural || item.qu_name || "",
      );
      return `${amount} ${unit}`.trim();
    },
    [fmt],
  );

  const columns = useMemo<DataTableColumn<ShoppingListItemView>[]>(
    () => [
      {
        id: "product",
        header: "Product / Note",
        accessor: (row) => [row.product_name, row.note].filter(Boolean).join(" "),
        sortValue: (row) => row.product_name ?? row.note ?? "",
        groupValue: (row) => row.product_name ?? "",
        mobilePriority: 1,
        cell: (row) => (
          <span className={cn(row.done === 1 && "line-through")}>
            {row.product_id !== null ? (
              <>
                <button
                  type="button"
                  className="font-medium underline-offset-2 hover:underline"
                  onClick={() => setCardProductId(row.product_id)}
                >
                  {row.product_name}
                </button>
                {row.note ? <br /> : null}
              </>
            ) : null}
            {row.note ? <em className="whitespace-pre-line">{row.note}</em> : null}
          </span>
        ),
      },
      {
        id: "amount",
        header: "Amount",
        accessor: (row) => amountText(row),
        sortValue: (row) => row.amount,
        mobilePriority: 2,
      },
      {
        id: "product_group",
        header: "Product group",
        accessor: (row) => row.product_group_name ?? "",
        groupValue: (row) => row.product_group_name ?? "Ungrouped",
        defaultHidden: true,
      },
      {
        id: "status",
        header: "Status",
        accessor: (row) => statusText(row),
        disabled: true,
      },
      {
        id: "last_price_unit",
        header: "Last price (Unit)",
        accessor: (row) => row.last_price_unit,
        cell: (row) => fmt.currency(row.last_price_unit),
        align: "end",
        defaultHidden: true,
        disabled: !priceTracking,
      },
      {
        id: "last_price_total",
        header: "Last price (Total)",
        accessor: (row) => row.last_price_total,
        cell: (row) => fmt.currency(row.last_price_total),
        align: "end",
        defaultHidden: true,
        disabled: !priceTracking,
      },
      {
        id: "default_store",
        header: "Default store",
        accessor: (row) => row.default_shopping_location_name ?? "",
        groupValue: (row) => row.default_shopping_location_name ?? "",
        defaultHidden: true,
        disabled: !priceTracking,
      },
      {
        id: "barcodes",
        header: "Barcodes",
        accessor: (row) => (row.product_barcodes ?? "").split(",").filter(Boolean).join(", "),
        defaultHidden: true,
      },
      {
        id: "note",
        header: "Note",
        accessor: (row) => row.note ?? "",
        groupValue: (row) => row.note ?? "",
        defaultHidden: true,
        hideable: true,
      },
    ],
    [amountText, fmt, priceTracking],
  );

  const rows = useMemo(() => filterByStatus(data.items, status), [data.items, status]);

  const addItem: PageAction = {
    label: "Add item",
    icon: <PlusIcon />,
    onSelect: () => setEditingItem("new"),
  };

  const clearAll = async () => {
    const title =
      multipleLists && list
        ? sprintf('Are you sure you want to empty shopping list "%s"?', list.name)
        : "Are you sure you want to empty the shopping list?";
    if (!(await confirm({ title, destructive: true }))) return;
    await run(() => clearList(listId, false));
  };

  const deleteList = async () => {
    if (!list) return;
    const ok = await confirm({
      title: sprintf('Are you sure you want to delete shopping list "%s"?', list.name),
      destructive: true,
    });
    if (!ok) return;
    await run(
      () => deleteObject("shopping_lists", listId),
      () => {
        router.push("/shoppinglist");
        router.refresh();
      },
    );
  };

  const saveNotes = (html: string) =>
    run(
      () => saveObject("shopping_lists", listId, { description: html }),
      () => setNotesDirty(false),
    );

  const headerActions = (
    <>
      {multipleLists ? (
        <div className="flex items-center gap-2">
          <Label htmlFor="selected-shopping-list" className="sr-only">
            Shopping list
          </Label>
          <Select value={String(listId)} onValueChange={(v) => openList(Number(v))}>
            <SelectTrigger id="selected-shopping-list" className="min-w-48">
              <SelectValue placeholder="Shopping list" />
            </SelectTrigger>
            <SelectContent>
              {data.lists.map((l) => (
                <SelectItem key={l.id} value={String(l.id)}>
                  {`${l.name} (${l.item_count})`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            List actions <ChevronDownIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {multipleLists ? (
            <>
              <DropdownMenuItem onSelect={() => setEditingList("new")}>
                New shopping list
              </DropdownMenuItem>
              <DropdownMenuItem disabled={!list} onSelect={() => setEditingList("edit")}>
                Edit shopping list
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                disabled={listId === 1 || !list}
                onSelect={() => void deleteList()}
              >
                Delete shopping list
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() =>
                  void run(
                    () => copyList(listId).then(openList),
                    () => undefined,
                  )
                }
              >
                Copy
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuItem onSelect={print.show}>Print</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button type="button" variant="outline" onClick={() => void clearAll()}>
        Clear list
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => void run(() => clearList(listId, true))}
      >
        Clear done items
      </Button>
      {stockFeature ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              Stock actions <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              disabled={stockAddItems(data.items).length === 0}
              onSelect={() =>
                setWorkflow({ items: stockAddItems(data.items), all: true, index: 0 })
              }
            >
              Add all list items to stock
            </DropdownMenuItem>
            {!data.autoAddBelowMinStock ? (
              <DropdownMenuItem onSelect={() => void run(() => addMissingProducts(listId))}>
                Add products that are below defined min. stock amount
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem onSelect={() => void run(() => addOverdueAndExpiredProducts(listId))}>
              Add overdue/expired products
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </>
  );

  const editTarget: ItemFormData | null =
    editingItem === null
      ? null
      : editingItem === "new"
        ? itemForm
        : {
            ...itemForm,
            item: {
              id: editingItem.id,
              shopping_list_id: listId,
              product_id: editingItem.product_id,
              amount: editingItem.amount_stock,
              qu_id: editingItem.qu_id,
              note: editingItem.note,
            },
          };

  return (
    <>
      <div className="print:hidden">
        <ListPage
          title="Shopping list"
          description={
            priceTracking ? (
              <span data-testid="shopping-list-total-value">
                {sprintf("%s total value", fmt.currency(data.totalValue))}
              </span>
            ) : undefined
          }
          primaryAction={addItem}
          actions={headerActions}
          filters={
            <FilterBar
              onClear={
                search || status
                  ? () => {
                      setSearch("");
                      setStatus("");
                    }
                  : undefined
              }
            >
              <SearchFilter value={search} onChange={setSearch} />
              <SelectFilter
                label="Status"
                value={status}
                onChange={setStatus}
                options={
                  stockFeature
                    ? STATUS_FILTER_OPTIONS
                    : STATUS_FILTER_OPTIONS.filter((o) => o.value !== STATUS_FILTER.belowMinStock)
                }
              />
              {stockFeature && data.missingProductsCount > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={status === STATUS_FILTER.belowMinStock}
                  onClick={() => setStatus(STATUS_FILTER.belowMinStock)}
                >
                  {sprintf(
                    data.missingProductsCount === 1
                      ? "%s product is below defined min. stock amount"
                      : "%s products are below defined min. stock amount",
                    data.missingProductsCount,
                  )}
                </Button>
              ) : null}
            </FilterBar>
          }
        >
          <DataTable
            tableId="shoppinglist-table"
            label="Shopping list"
            data={rows}
            columns={columns}
            getRowId={(row) => String(row.id)}
            search={search}
            defaultGroupBy={DEFAULT_GROUP_BY}
            rowLabel={(row) => row.product_name ?? row.note ?? ""}
            rowClassName={(row) =>
              cn(
                row.below_min_stock && STATUS_ROW_CLASS.info,
                row.done === 1 && STATUS_ROW_CLASS.muted,
              ) || undefined
            }
            emptyState={<EmptyState title="The shopping list is empty" action={addItem} />}
            rowActions={(row) => [
              {
                label: row.done === 1 ? "Mark this item as undone" : "Mark this item as done",
                icon: <CheckIcon />,
                inline: true,
                onSelect: () => void run(() => setItemDone(row.id, row.done !== 1)),
              },
              {
                label: "Edit this item",
                icon: <PencilIcon />,
                inline: true,
                onSelect: () => setEditingItem(row),
              },
              {
                label: "Delete this item",
                icon: <TrashIcon />,
                destructive: true,
                inline: true,
                onSelect: () => void run(() => deleteObject("shopping_list", row.id)),
              },
              ...(stockFeature
                ? [
                    {
                      label: "Add this item to stock",
                      icon: <ShoppingCartIcon />,
                      inline: true,
                      disabled: row.product_id === null,
                      onSelect: () => setWorkflow({ items: [row], all: false, index: 0 }),
                    },
                  ]
                : []),
            ]}
          />
          <section className="mt-6 grid gap-2" aria-labelledby="shopping-list-notes-label">
            <Label id="shopping-list-notes-label" htmlFor="notes">
              Notes
            </Label>
            <RichTextEditor
              id="notes"
              value={notes}
              minHeight={120}
              onChange={(html) => {
                setNotes(html);
                setNotesDirty(html !== (list?.description ?? ""));
              }}
            />
            <div className="flex gap-2">
              <Button
                type="button"
                disabled={!notesDirty || !list}
                onClick={() => void saveNotes(notes)}
              >
                Save
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!notes || !list}
                onClick={() => {
                  setNotes("");
                  void saveNotes("");
                }}
              >
                Clear
              </Button>
            </div>
          </section>
        </ListPage>
      </div>

      <ShoppingListPrintView
        listName={list?.name ?? null}
        description={list?.description ?? null}
        items={data.items}
        amountText={amountText}
        printedAt={print.printedAt}
      />

      {editTarget ? (
        <ShoppingListItemDialog
          key={editingItem === "new" ? "new" : editTarget.item?.id}
          data={editTarget}
          query={{ list: listId }}
          onClose={(savedListId) => {
            setEditingItem(null);
            if (savedListId === null) return;
            if (savedListId === listId) router.refresh();
            else openList(savedListId);
          }}
        />
      ) : null}
      {editingList ? (
        <ShoppingListEditDialog
          list={editingList === "edit" && list ? { id: list.id, name: list.name } : null}
          onClose={(id) => {
            setEditingList(null);
            if (id === null) return;
            openList(id);
            router.refresh();
          }}
        />
      ) : null}
      <ProductCardDialog
        open={cardProductId !== null}
        onOpenChange={(open) => !open && setCardProductId(null)}
        productId={cardProductId}
        formatOptions={data.formatOptions}
      />
      {workflow ? (
        <StockAddWorkflow
          items={workflow.items}
          all={workflow.all}
          index={workflow.index}
          amountText={amountText}
          onIndexChange={(index) => setWorkflow({ ...workflow, index })}
          onBooked={(item) => void run(() => deleteObject("shopping_list", item.id))}
          onClose={() => setWorkflow(null)}
        />
      ) : null}
      {print.open ? <PrintDialog onClose={print.close} onPrint={print.print} /> : null}
    </>
  );
}
