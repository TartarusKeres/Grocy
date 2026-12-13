// Owner WP: P5-11
// Legacy route (reference/ui-routes.md):
//   GET /stockjournal/summary -> StockController::JournalSummary (views/stockjournalsummary.blade.php, public/viewjs/stockjournalsummary.js)
import type { Metadata } from "next";

import { JournalSummary } from "@/features/stock-journal/components/journal-summary";
import { loadJournalSummary } from "@/features/stock-journal/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Stock journal summary" };

export default async function Page({ searchParams }: PageProps<"/stockjournal/summary">) {
  const ctx = await getPageRequestContext();
  const data = await loadJournalSummary(ctx, await searchParams);
  return <JournalSummary data={data} />;
}
