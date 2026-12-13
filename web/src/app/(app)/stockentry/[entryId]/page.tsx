// Owner WP: P5-07
// Legacy route (reference/ui-routes.md):
//   GET /stockentry/{entryId} -> StockController::StockEntryEditForm (views/stockentryform.blade.php, public/viewjs/stockentryform.js)
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StockEntryEditPage } from "@/features/stock-overview/components/stock-entry-form";
import { loadStockEntryForm } from "@/features/stock-overview/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Edit stock entry" };

export default async function Page({ params, searchParams }: PageProps<"/stockentry/[entryId]">) {
  const ctx = await getPageRequestContext();
  const data = await loadStockEntryForm(ctx, (await params).entryId, await searchParams);
  if (!data) notFound();
  return <StockEntryEditPage data={data} />;
}
