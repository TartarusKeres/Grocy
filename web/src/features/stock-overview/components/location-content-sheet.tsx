"use client";
// Owner WP: P5-07
// Legacy: views/locationcontentsheet.blade.php, public/viewjs/locationcontentsheet.js
import { CircleHelpIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { flushSync } from "react-dom";

import { PageHeader } from "@/components/grocy/page-templates";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatPrintTimestamp } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { LocationContentSheetData } from "../types";

function Help({ text }: { readonly text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={text} className="text-muted-foreground">
          <CircleHelpIcon className="size-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{text}</TooltipContent>
    </Tooltip>
  );
}

export function LocationContentSheet({ data }: { readonly data: LocationContentSheetData }) {
  const router = useRouter();
  const pathname = usePathname();
  /** `null` = print every location (one per page), else only this location. */
  const [printOnly, setPrintOnly] = useState<number | null>(null);
  const [printedAt, setPrintedAt] = useState("");

  const print = (locationId: number | null) => {
    flushSync(() => {
      setPrintOnly(locationId);
      setPrintedAt(formatPrintTimestamp(new Date()));
    });
    window.print();
  };

  return (
    <div data-template="location-content-sheet" className="grid gap-4">
      <div className="print:hidden">
        <PageHeader
          back={{ fallbackHref: "/stockoverview" }}
          title={
            <span className="inline-flex items-center gap-2">
              Location Content Sheet
              <Help text="Here you can print a page per location with the current stock, maybe to hang it there and note the consumed things on it" />
            </span>
          }
          actions={
            <Button variant="outline" size="lg" onClick={() => print(null)}>
              Print (all locations)
            </Button>
          }
        />
        <div className="mt-2 flex items-center gap-2">
          {/* Legacy label quirk: ticked (the default) hides out-of-stock products. */}
          <Checkbox
            id="include-out-of-stock"
            checked={!data.includeOutOfStock}
            onCheckedChange={(checked) =>
              router.replace(checked ? pathname : `${pathname}?include_out_of_stock=true`, {
                scroll: false,
              })
            }
          />
          <Label htmlFor="include-out-of-stock" className="font-normal">
            Show only in stock products
          </Label>
          <Help text="Out of stock items will be shown at the products default location" />
        </div>
      </div>
      {data.locations.map((location, index) => (
        <section
          key={location.id}
          aria-labelledby={`location-${location.id}-title`}
          data-testid="location-sheet"
          className={cn(
            "grid gap-2",
            printOnly !== null && printOnly !== location.id && "print:hidden",
            printOnly === null && index < data.locations.length - 1 && "print:break-after-page",
          )}
        >
          <h2
            id={`location-${location.id}-title`}
            className="flex flex-wrap items-center justify-center gap-3 pt-4 text-center text-2xl font-semibold"
          >
            {location.name}
            <Button
              variant="outline"
              size="sm"
              className="print:hidden"
              onClick={() => print(location.id)}
            >
              Print (this location)
            </Button>
          </h2>
          <p className="hidden text-center text-sm print:block">Time of printing: {printedAt}</p>
          {/* FIX-008 A5: the scrolling wrapper is keyboard-reachable on phones. */}
          <div
            role="region"
            tabIndex={0}
            aria-label={`${location.name} content`}
            className="overflow-x-auto rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>[data-slot=table-container]]:overflow-visible"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-px whitespace-nowrap">Product</TableHead>
                  <TableHead className="w-px whitespace-nowrap">Amount</TableHead>
                  <TableHead>Consumed amount / Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {location.rows.map((row) => (
                  <TableRow key={`${row.product_id}`}>
                    <TableCell className="whitespace-nowrap">{row.product_name}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {row.amount_text} <span className="text-xs italic">{row.opened_text}</span>
                    </TableCell>
                    <TableCell />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      ))}
    </div>
  );
}
