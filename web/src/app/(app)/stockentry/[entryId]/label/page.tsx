// Owner WP: P2-19b
// Legacy route (reference/ui-routes.md):
//   GET /stockentry/{entryId}/label -> StockController::StockEntryGrocycodeLabel (views/stockentrylabel.blade.php)
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { basePath } from "@/client/api";
import { PrintLabelButton } from "@/features/stock-entry-label/print-button";
import { getPageRequestContext } from "@/server/auth";
import { NotFoundError } from "@/server/contracts";
import { getStockEntryLabel, type StockEntryLabel } from "@/server/services/grocycode-images";

async function loadLabel(entryId: string): Promise<StockEntryLabel> {
  const ctx = await getPageRequestContext();
  try {
    return await getStockEntryLabel(ctx, entryId);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/stockentry/[entryId]/label">): Promise<Metadata> {
  // Legacy <title>: the product name.
  return { title: (await loadLabel((await params).entryId)).product_name };
}

// Printing shows only the label: the app shell (sidebar, top bar) is hidden.
const PRINT_CSS = `@media print {
  body * { visibility: hidden; }
  #stock-entry-label, #stock-entry-label * { visibility: visible; }
  #stock-entry-label { position: fixed; left: 0; top: 0; margin: 0; }
}`;

/**
 * Port of `views/stockentrylabel.blade.php` (P2-19b): grocycode image, product name and, with due
 * date tracking, "DD: <best_before_date>"; printed with the browser (label printers dropped, ADR-011).
 */
export default async function Page({ params }: PageProps<"/stockentry/[entryId]/label">) {
  const { entryId } = await params;
  const label = await loadLabel(entryId);
  const ctx = await getPageRequestContext();
  const showDueDate = ctx.config.isFeatureEnabled("STOCK_BEST_BEFORE_DATE_TRACKING");
  return (
    <div className="flex flex-col items-start gap-4 p-4">
      <style>{PRINT_CSS}</style>
      <h1 className="sr-only">Stock entry label</h1>
      <p id="stock-entry-label" className="font-sans">
        {/* Rendered at 100 px and scaled down by CSS so printing stays sharp (legacy comment). */}
        {/* eslint-disable-next-line @next/next/no-img-element -- a PNG route, not a static asset */}
        <img
          src={`${basePath}/stockentry/${label.entry_id}/grocycode?size=100`}
          alt="Grocycode"
          className="float-left mt-0.5 mr-2 h-auto max-h-[25px] w-auto"
        />
        <span className="inline-block text-[20px] font-bold">{label.product_name}</span>
        <br />
        {showDueDate && <span>DD: {label.best_before_date}</span>}
      </p>
      <PrintLabelButton />
    </div>
  );
}
