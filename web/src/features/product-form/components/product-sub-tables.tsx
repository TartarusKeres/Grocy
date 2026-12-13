// Owner WP: P5-06
"use client";

/**
 * Edit-mode sections of the product form: Barcodes, Grocycode and "Product specific QU
 * conversions". Add/edit open the barcode form (P5-05) and the conversion form (P5-04) as pages
 * with `?product=<id>`; they return to this page (decision `p5-06-subforms-as-pages`).
 */
import { PencilIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import Link from "next/link";

import { api } from "@/client/api";
import {
  DataTable,
  type DataTableColumn,
  type DataTableRowAction,
} from "@/components/grocy/data-table";
import { showGenericError } from "@/components/grocy/form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { __n } from "@/i18n";
import { formatCurrency, formatQuantityAmount, type FormatOptions } from "@/lib/format";
import { formatGrocycode } from "@/lib/grocycode";

import type {
  ProductBarcodeRow,
  ProductFormData,
  ProductQuConversionRow,
  ProductRow,
  QuantityUnitRef,
} from "../types";

type Entity = "product_barcodes" | "quantity_unit_conversions";

function unitName(units: ReadonlyMap<number, QuantityUnitRef>, id: number | null): string {
  return id === null ? "" : (units.get(id)?.name ?? "");
}

/** Legacy "This means 1 %1$s is the same as %2$s %3$s" (`__n` with the unit's plural form). */
export function conversionMeaning(
  from: QuantityUnitRef | undefined,
  to: QuantityUnitRef | undefined,
  factor: number,
  opts: FormatOptions,
): string {
  const toName = to ? __n(factor, to.name, to.name_plural ?? "") : "";
  return `This means 1 ${from?.name ?? ""} is the same as ${formatQuantityAmount(factor, opts)} ${toName}`;
}

function SectionHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </CardHeader>
  );
}

const BARCODE_SORT = [{ id: "barcode", desc: false }] as const;
const CONVERSION_SORT = [{ id: "from", desc: false }] as const;

export function ProductSubTables({
  data,
  product,
}: {
  data: ProductFormData;
  product: ProductRow;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const opts = data.formatOptions;
  const units = useMemo(
    () => new Map(data.quantityUnits.map((u) => [u.id, u])),
    [data.quantityUnits],
  );
  const stores = useMemo(
    () => new Map(data.shoppingLocations.map((s) => [s.id, s.name])),
    [data.shoppingLocations],
  );
  const returnTo = `&returnto=${encodeURIComponent(`/product/${product.id}`)}`;

  async function remove(entity: Entity, id: number, question: string) {
    if (!(await confirm({ title: question, destructive: true }))) return;
    try {
      await api.DELETE("/objects/{entity}/{objectId}", {
        params: { path: { entity, objectId: id } },
      });
    } catch (error) {
      showGenericError("Error while deleting", error);
      return;
    }
    router.refresh();
  }

  const barcodeColumns = useMemo<DataTableColumn<ProductBarcodeRow>[]>(
    () => [
      { id: "barcode", header: "Barcode", accessor: (r) => r.barcode, mobilePriority: 1 },
      {
        id: "store",
        header: "Store",
        accessor: (r) =>
          r.shopping_location_id === null ? "" : (stores.get(r.shopping_location_id) ?? ""),
        allowGrouping: true,
        disabled: !data.flags.priceTracking,
      },
      {
        id: "qu",
        header: "Quantity unit",
        accessor: (r) => unitName(units, r.qu_id),
        allowGrouping: true,
      },
      {
        id: "amount",
        header: "Amount",
        accessor: (r) => r.amount,
        cell: (r) => (r.amount ? formatQuantityAmount(r.amount, opts) : ""),
      },
      {
        id: "last_price",
        header: "Last price",
        accessor: (r) => r.last_price,
        cell: (r) => formatCurrency(r.last_price, opts),
        defaultHidden: true,
        disabled: !data.flags.priceTracking,
      },
      { id: "note", header: "Note", accessor: (r) => r.note, defaultHidden: true },
    ],
    [stores, units, opts, data.flags.priceTracking],
  );

  const conversionColumns = useMemo<DataTableColumn<ProductQuConversionRow>[]>(
    () => [
      {
        id: "from",
        header: "Quantity unit from",
        accessor: (r) => unitName(units, r.from_qu_id),
        allowGrouping: true,
        mobilePriority: 1,
      },
      {
        id: "to",
        header: "Quantity unit to",
        accessor: (r) => unitName(units, r.to_qu_id),
        allowGrouping: true,
        mobilePriority: 2,
      },
      {
        id: "factor",
        header: "Factor",
        accessor: (r) => r.factor,
        cell: (r) => formatQuantityAmount(r.factor, opts),
      },
      {
        id: "meaning",
        header: "Meaning",
        sortable: false,
        accessor: (r) =>
          conversionMeaning(units.get(r.from_qu_id), units.get(r.to_qu_id), r.factor, opts),
        cellClassName: "italic",
      },
    ],
    [units, opts],
  );

  const barcodeActions = (row: ProductBarcodeRow): DataTableRowAction[] => [
    {
      label: "Edit this item",
      icon: <PencilIcon />,
      href: `/productbarcodes/${row.id}?product=${product.id}${returnTo}`,
      inline: true,
    },
    {
      label: "Delete this item",
      icon: <Trash2Icon />,
      destructive: true,
      inline: true,
      onSelect: () =>
        void remove("product_barcodes", row.id, "Are you sure you want to remove this barcode?"),
    },
  ];
  const conversionActions = (row: ProductQuConversionRow): DataTableRowAction[] => [
    {
      label: "Edit this item",
      icon: <PencilIcon />,
      href: `/quantityunitconversion/${row.id}?product=${product.id}${returnTo}`,
      inline: true,
    },
    {
      label: "Delete this item",
      icon: <Trash2Icon />,
      destructive: true,
      inline: true,
      onSelect: () =>
        void remove(
          "quantity_unit_conversions",
          row.id,
          "Are you sure you want to remove this conversion?",
        ),
    },
  ];

  return (
    <>
      {data.flags.stock ? (
        <Card data-section="barcodes">
          <SectionHeader title="Barcodes">
            <Button asChild size="sm">
              <Link href={`/productbarcodes/new?product=${product.id}${returnTo}`}>Add</Link>
            </Button>
          </SectionHeader>
          <CardContent>
            <DataTable
              tableId="barcode-table"
              label="Barcodes"
              data={data.barcodes}
              columns={barcodeColumns}
              defaultSort={BARCODE_SORT}
              rowActions={barcodeActions}
              getRowId={(r) => String(r.id)}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card data-section="grocycode">
        <SectionHeader title="Grocycode" />
        <CardContent className="grid gap-1 text-sm">
          <p className="text-muted-foreground">
            Grocycode is a unique referer to this Product in your Grocy instance - print it onto a
            label and scan it like any other barcode
          </p>
          <code data-testid="product-grocycode">{formatGrocycode("p", product.id)}</code>
          {/* Extension point (P2-19b, release B4): the Grocycode image and its Download link. */}
        </CardContent>
      </Card>

      <Card data-section="qu-conversions">
        <SectionHeader title="Product specific QU conversions">
          <Button asChild size="sm">
            <Link href={`/quantityunitconversion/new?product=${product.id}${returnTo}`}>Add</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link
              href={`/quantityunitconversionsresolved?product=${product.id}`}
              title="This shows all to this product directly or indirectly related quantity units and their derived conversion factors"
            >
              Show resolved conversions
            </Link>
          </Button>
        </SectionHeader>
        <CardContent>
          <DataTable
            tableId="qu-conversions-table-products"
            label="Product specific QU conversions"
            data={data.conversions}
            columns={conversionColumns}
            defaultSort={CONVERSION_SORT}
            rowActions={conversionActions}
            getRowId={(r) => String(r.id)}
          />
        </CardContent>
      </Card>
    </>
  );
}
