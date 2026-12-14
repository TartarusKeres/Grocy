// Owner WP: P4-07
"use client";

import { SigmaIcon, ShoppingCartIcon, SquarePenIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useMemo, useState, type ReactNode } from "react";

import { LineChart } from "@/components/grocy/charts";
import { RichTextContent } from "@/components/grocy/rich-text";
import { useOptionalShell } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatCurrency, type FormatOptions, type Timeago } from "@/lib/format";
import type { FeatureFlag } from "@/server/contracts/config";

import { useProductDetails, useProductPriceHistory } from "./use-product-card-data";
import {
  buildPriceHistorySeries,
  buildProductCardView,
  type PriceText,
  type ProductDetails,
} from "./view-model";

export interface ProductCardProps {
  /** The product to show; `null` renders nothing. */
  readonly productId: number | null;
  /** Currency and decimal places (server pages: `getFormatOptions(ctx)` from `@/server/i18n`). */
  readonly formatOptions: FormatOptions;
  /** Reference time for "Today" / "5 days ago" (tests). Default: the time of the first render. */
  readonly now?: Date;
  readonly className?: string;
}

/** Feature flags the card reads; outside a shell every flag counts as enabled. */
function useFlag(flag: FeatureFlag): boolean {
  const shell = useOptionalShell();
  return shell ? shell.featureFlags[flag] === true : true;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="inline font-semibold">{label}:</dt> <dd className="inline">{children}</dd>
    </div>
  );
}

function TimeagoText({ value }: { value: Timeago }) {
  return (
    <>
      {value.date}
      {value.relative ? (
        <span className="ml-1 text-sm text-muted-foreground italic">{value.relative}</span>
      ) : null}
    </>
  );
}

function Price({ value }: { value: PriceText }) {
  if (!value.tooltip) {
    return <>{value.text}</>;
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="cursor-help underline decoration-dotted">
          {value.text}
        </span>
      </TooltipTrigger>
      <TooltipContent>{value.tooltip}</TooltipContent>
    </Tooltip>
  );
}

function Description({ html }: { html: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="mb-2">
      <RichTextContent
        html={html}
        className={expanded ? "text-muted-foreground" : "line-clamp-2 text-muted-foreground"}
      />
      <Button
        type="button"
        variant="link"
        size="sm"
        className="h-auto p-0"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded ? "Show less" : "Show more"}
      </Button>
    </div>
  );
}

function HeaderLinks({ productId }: { productId: number }) {
  const pathname = usePathname();
  const shoppingList = useFlag("SHOPPINGLIST");
  const link = "h-6 px-2 text-xs";
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      <Button asChild variant="outline" size="sm" className={link}>
        <Link href={`/stockentries?product=${productId}`}>Stock entries</Link>
      </Button>
      <Button asChild variant="outline" size="sm" className={link}>
        <Link href={`/stockjournal?product=${productId}`}>Stock journal</Link>
      </Button>
      {shoppingList ? (
        <Button asChild variant="outline" size="sm" className={link}>
          <Link
            href={`/shoppinglistitem/new?updateexistingproduct&list=1&product=${productId}`}
            aria-label="Add to shopping list"
            title="Add to shopping list"
          >
            <ShoppingCartIcon aria-hidden />
          </Link>
        </Button>
      ) : null}
      <Button asChild variant="outline" size="sm" className={link}>
        <Link
          href={`/product/${productId}?returnto=${encodeURIComponent(pathname ?? "/")}`}
          aria-label="Edit product"
          title="Edit product"
        >
          <SquarePenIcon aria-hidden />
        </Link>
      </Button>
    </div>
  );
}

function PriceHistory({
  productId,
  details,
  formatOptions,
}: {
  productId: number;
  details: ProductDetails;
  formatOptions: FormatOptions;
}) {
  const history = useProductPriceHistory(productId);
  const series = useMemo(
    () => buildPriceHistorySeries(history.data ?? [], details),
    [history.data, details],
  );
  const formatValue = useCallback((v: number) => formatCurrency(v, formatOptions), [formatOptions]);
  return (
    <section className="mt-4">
      <h3 className="mb-2 text-base font-semibold">Price history</h3>
      {history.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <LineChart
          label="Price history"
          series={series}
          trendline
          beginAtZero
          formatValue={formatValue}
          height={220}
          empty={<p className="italic">No price history available</p>}
        />
      )}
    </section>
  );
}

function CardBody({
  details,
  formatOptions,
  now,
}: {
  details: ProductDetails;
  formatOptions: FormatOptions;
  now: Date;
}) {
  const priceTracking = useFlag("STOCK_PRICE_TRACKING");
  const locationTracking = useFlag("STOCK_LOCATION_TRACKING");
  const bestBeforeTracking = useFlag("STOCK_BEST_BEFORE_DATE_TRACKING");
  const view = useMemo(
    () => buildProductCardView(details, formatOptions, now),
    [details, formatOptions, now],
  );
  return (
    <>
      <h3 className="mb-2 text-xl font-semibold">{view.name}</h3>
      {view.description ? <Description html={view.description} /> : null}
      <dl className="space-y-0.5 text-sm">
        <Row label="Stock amount">
          {view.ownStockHidden ? null : (
            <span>
              {view.stockAmount} {view.stockUnit}
            </span>
          )}
          {view.stockOpened ? (
            <span className="ml-1 text-xs italic">{view.stockOpened}</span>
          ) : null}
          {view.aggregated ? (
            <span
              className={
                view.ownStockHidden ? "text-muted-foreground" : "pl-2 text-muted-foreground"
              }
            >
              <SigmaIcon className="inline size-3.5 align-[-2px]" aria-label="Aggregated" />{" "}
              {view.aggregated.amount} {view.aggregated.unit}
              {view.aggregated.opened ? (
                <span className="ml-1 text-xs italic">{view.aggregated.opened}</span>
              ) : null}
            </span>
          ) : null}
        </Row>
        {priceTracking ? <Row label="Stock value">{view.stockValue}</Row> : null}
        {locationTracking ? <Row label="Default location">{view.location}</Row> : null}
        <Row label="Last purchased">
          <TimeagoText value={view.lastPurchased} />
        </Row>
        <Row label="Last used">
          <TimeagoText value={view.lastUsed} />
        </Row>
        {priceTracking ? (
          <Row label="Last price">
            <Price value={view.lastPrice} />
          </Row>
        ) : null}
        {priceTracking ? (
          <Row label="Average price">
            <Price value={view.averagePrice} />
          </Row>
        ) : null}
        {bestBeforeTracking ? <Row label="Average shelf life">{view.averageShelfLife}</Row> : null}
        <Row label="Spoil rate">{view.spoilRate}</Row>
      </dl>
      {view.pictureUrl ? (
        <p className="mx-auto mt-3 w-3/4">
          {/* Legacy #productcard-product-picture; a plain img: the API serves the downscaled copy. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={view.pictureUrl}
            alt={`Picture of ${view.name}`}
            loading="lazy"
            className="h-auto max-w-full rounded-md border p-1"
          />
        </p>
      ) : null}
      {priceTracking ? (
        <PriceHistory productId={view.productId} details={details} formatOptions={formatOptions} />
      ) : null}
    </>
  );
}

/**
 * Product overview card (legacy `components/productcard`): stock amounts (opened, aggregated over
 * sub-products), value, location, last purchase/use, prices, shelf life, spoil rate and the price
 * history per store, with links to stock entries, journal, shopping list and the product form.
 * Data comes from `GET /stock/products/{id}` (+ `/price-history`); invalidate
 * `productDetailsQueryKey(id)` after a booking to refresh it.
 */
export function ProductCard({ productId, formatOptions, now, className }: ProductCardProps) {
  const [firstRender] = useState(() => new Date());
  const details = useProductDetails(productId);
  if (productId === null) {
    return null;
  }
  return (
    <Card className={className} data-testid="product-card">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">Product overview</CardTitle>
        <HeaderLinks productId={productId} />
      </CardHeader>
      <CardContent>
        {details.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {details.error.message}
          </p>
        ) : details.data ? (
          <CardBody details={details.data} formatOptions={formatOptions} now={now ?? firstRender} />
        ) : (
          <div className="space-y-2" aria-busy="true">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export interface ProductCardDialogProps extends Omit<ProductCardProps, "className"> {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** The card as a modal (legacy `productcard-modal`, opened by `.productcard-trigger` links). */
export function ProductCardDialog({ open, onOpenChange, ...card }: ProductCardDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogTitle className="sr-only">Product overview</DialogTitle>
        <ProductCard {...card} className="border-0 shadow-none" />
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
