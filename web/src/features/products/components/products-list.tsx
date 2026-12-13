"use client";
// Owner WP: P5-05
/**
 * The products list (legacy `products` view and `products.js`, ADR-011: no userfields, no label
 * printer entry).
 *
 * - Filters: Search (`all` clears it), Product group (client side, preselected by
 *   `?product-group=`), Status and "Show disabled" (server side: they reload the page with
 *   `?filter=` / `?include_disabled`, like legacy), Clear filter.
 * - Row actions: Edit this item (`/product/{id}`), Delete this item (confirm, `DELETE
 *   objects/products/{id}`), Copy (`POST stock/products/{id}/copy`, then the new product's form),
 *   Merge (dialog, `POST stock/products/{keep}/merge/{remove}`).
 */
import { CopyIcon, GitMergeIcon, ImageIcon, PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import { showGenericError } from "@/components/grocy/form";
import {
  EmptyState,
  FilterBar,
  ListPage,
  PageActionButton,
  SearchFilter,
  SelectFilter,
  STATUS_ROW_CLASS,
  SwitchFilter,
  type PageAction,
} from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { sprintf } from "@/i18n";
import { formatQuantityAmount, type FormatOptions } from "@/lib/format";

import { copyProduct, deleteProduct } from "../api";
import {
  clearedProductsListHref,
  effectiveProductSearch,
  productPictureUrl,
  productsListHref,
} from "../query";
import type {
  ProductListRow,
  ProductStatusFilter,
  ProductsListData,
  ProductsListQuery,
} from "../types";

import { MergeProductsDialog } from "./merge-products-dialog";

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "name", desc: false }];

export const DELETE_PRODUCT_HINT =
  "This also removes any stock amount, the journal and all other references of this product - consider disabling it instead, if you want to keep that and just hide the product.";

const STATUS_OPTIONS = [
  { value: "only_in_stock", label: "In stock products" },
  { value: "only_out_of_stock", label: "Out of stock products" },
] as const;

/**
 * The product name cell (legacy `productcard-trigger`). Extension point: the product card (P4-07)
 * opens from here once it exists.
 */
function ProductNameCell({ row }: { row: ProductListRow }) {
  return (
    <span className="inline-flex items-center gap-1" data-product-id={row.id}>
      {row.name}
      {row.picture_file_name ? (
        <ImageIcon
          className="size-4 text-muted-foreground"
          role="img"
          aria-label="This product has a picture"
        />
      ) : null}
    </span>
  );
}

export function productColumns(
  flags: ProductsListData["flags"],
  formatOptions: FormatOptions,
): DataTableColumn<ProductListRow>[] {
  return [
    {
      id: "name",
      header: "Name",
      accessor: (row) => row.name,
      cell: (row) => <ProductNameCell row={row} />,
      hideable: false,
      mobilePriority: 1,
    },
    {
      id: "location",
      header: "Location",
      accessor: (row) => row.location_name,
      allowGrouping: true,
      disabled: !flags.locationTracking,
      mobilePriority: 2,
    },
    {
      id: "min_stock_amount",
      header: "Min. stock amount",
      accessor: (row) => row.min_stock_amount,
      cell: (row) => formatQuantityAmount(row.min_stock_amount, formatOptions),
      groupValue: (row) => formatQuantityAmount(row.min_stock_amount, formatOptions),
      align: "end",
    },
    {
      id: "qu_purchase",
      header: "Default quantity unit purchase",
      accessor: (row) => row.qu_purchase_name,
    },
    {
      id: "qu_stock",
      header: "Quantity unit stock",
      accessor: (row) => row.qu_stock_name,
      allowGrouping: true,
    },
    {
      id: "product_group",
      header: "Product group",
      accessor: (row) => row.product_group_name,
      mobilePriority: 3,
    },
    {
      id: "default_store",
      header: "Default store",
      accessor: (row) => row.shopping_location_name,
      allowGrouping: true,
      disabled: !flags.priceTracking,
    },
    {
      id: "grocycode",
      header: "Grocycode",
      cell: (row) => (
        // eslint-disable-next-line @next/next/no-img-element -- server-rendered barcode image
        <img
          src={`/product/${row.id}/grocycode?size=25`}
          alt={`Grocycode of ${row.name}`}
          loading="lazy"
        />
      ),
      sortable: false,
      searchable: false,
      defaultHidden: true,
      mobilePriority: 0,
    },
    {
      id: "picture",
      header: "Product picture",
      cell: (row) =>
        row.picture_file_name ? (
          // eslint-disable-next-line @next/next/no-img-element -- legacy files API thumbnail
          <img
            src={productPictureUrl(row.picture_file_name)}
            alt={`Picture of ${row.name}`}
            loading="lazy"
          />
        ) : null,
      sortable: false,
      searchable: false,
      defaultHidden: true,
      mobilePriority: 0,
    },
  ];
}

export interface ProductsListProps {
  readonly data: ProductsListData;
  readonly query: ProductsListQuery;
}

export function ProductsList({ data, query }: ProductsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState(() =>
    query.productGroupId !== null && data.productGroups.some((g) => g.id === query.productGroupId)
      ? String(query.productGroupId)
      : "",
  );
  const [mergeKeepId, setMergeKeepId] = useState<number | null>(null);

  const columns = useMemo(
    () => productColumns(data.flags, data.formatOptions),
    [data.flags, data.formatOptions],
  );
  const rows = useMemo(
    () =>
      groupFilter === ""
        ? [...data.products]
        : data.products.filter((p) => String(p.product_group_id) === groupFilter),
    [data.products, groupFilter],
  );

  const current = searchParams.toString();
  const add: PageAction = { label: "Add", icon: <PlusIcon />, href: "/product/new" };
  const presets: PageAction = {
    label: "Presets for new products",
    href: "/stocksettings#productpresets",
  };
  const filtered =
    search !== "" || groupFilter !== "" || query.includeDisabled || query.status !== "all";

  const remove = async (row: ProductListRow) => {
    const ok = await confirm({
      title: sprintf('Are you sure you want to delete product "%s"?', row.name),
      description: DELETE_PRODUCT_HINT,
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteProduct(row.id);
      router.refresh();
    } catch (error) {
      showGenericError("Error while deleting", error);
    }
  };

  const copy = async (row: ProductListRow) => {
    try {
      const id = await copyProduct(row.id);
      router.push(`/product/${id}`);
    } catch (error) {
      showGenericError("Error while saving, probably this item already exists", error);
    }
  };

  const clear = () => {
    setSearch("");
    setGroupFilter("");
    if (query.includeDisabled || query.status !== "all") {
      router.replace(clearedProductsListHref(current));
    }
  };

  return (
    <>
      <ListPage
        title="Products"
        primaryAction={add}
        actions={<PageActionButton action={presets} secondary />}
        filters={
          <FilterBar onClear={filtered ? clear : undefined}>
            <SearchFilter value={search} onChange={setSearch} />
            <SelectFilter
              label="Product group"
              value={groupFilter}
              onChange={setGroupFilter}
              options={data.productGroups.map((g) => ({ value: String(g.id), label: g.name }))}
            />
            <SelectFilter
              label="Status"
              value={query.status === "all" || query.status === null ? "" : query.status}
              onChange={(value) =>
                router.replace(
                  productsListHref(current, {
                    status: (value === "" ? "all" : value) as ProductStatusFilter,
                  }),
                )
              }
              options={STATUS_OPTIONS}
            />
            <SwitchFilter
              label="Show disabled"
              checked={query.includeDisabled}
              onChange={(checked) =>
                router.replace(productsListHref(current, { includeDisabled: checked }))
              }
            />
          </FilterBar>
        }
      >
        <DataTable
          tableId="products-table"
          label="Products"
          data={rows}
          columns={columns}
          getRowId={(row) => String(row.id)}
          search={effectiveProductSearch(search)}
          defaultSort={DEFAULT_SORT}
          rowLabel={(row) => row.name}
          rowClassName={(row) => (row.active === 1 ? undefined : STATUS_ROW_CLASS.muted)}
          emptyState={<EmptyState title="No products yet" action={add} />}
          rowActions={(row) => [
            {
              label: "Edit this item",
              icon: <PencilIcon />,
              inline: true,
              href: `/product/${row.id}`,
            },
            {
              label: "Delete this item",
              icon: <TrashIcon />,
              destructive: true,
              inline: true,
              onSelect: () => void remove(row),
            },
            { label: "Copy", icon: <CopyIcon />, onSelect: () => void copy(row) },
            { label: "Merge", icon: <GitMergeIcon />, onSelect: () => setMergeKeepId(row.id) },
          ]}
        />
      </ListPage>
      {mergeKeepId !== null ? (
        <MergeProductsDialog
          key={mergeKeepId}
          products={data.products}
          keepId={mergeKeepId}
          onClose={(merged) => {
            setMergeKeepId(null);
            if (merged) router.refresh();
          }}
        />
      ) : null}
    </>
  );
}
